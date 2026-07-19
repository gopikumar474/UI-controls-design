import { useMemo, useState, useEffect, useCallback, memo } from 'react';

const defaultExternalNodeMap = {
  root: [
    { id: 'electronics', label: 'Electronics', hasChildren: true },
    { id: 'fashion', label: 'Fashion', hasChildren: true },
    { id: 'home', label: 'Home', hasChildren: true },
  ],
  electronics: [
    { id: 'phones', label: 'Phones', hasChildren: false },
    { id: 'laptops', label: 'Laptops', hasChildren: false },
    { id: 'accessories', label: 'Accessories', hasChildren: false },
  ],
  fashion: [
    { id: 'men', label: 'Men', hasChildren: false },
    { id: 'women', label: 'Women', hasChildren: false },
  ],
  home: [
    { id: 'kitchen', label: 'Kitchen', hasChildren: false },
    { id: 'decor', label: 'Decor', hasChildren: false },
  ],
};

async function defaultFetchExternalNodes(parentId) {
  await new Promise((resolve) => setTimeout(resolve, 800));
  const result = defaultExternalNodeMap[parentId] ?? [];
  if (!result.length) {
    throw new Error(`No data returned for parent ${parentId}`);
  }
  return result.map((item) => ({
    ...item,
    children: [],
    expanded: false,
    loadingChildren: false,
    loadedChildren: false,
  }));
}

function findNodeById(nodes, id) {
  for (const node of nodes) {
    if (node.id === id) return node;
    if (node.children?.length) {
      const child = findNodeById(node.children, id);
      if (child) return child;
    }
  }
  return null;
}

function updateNodeInTree(nodes, id, updater) {
  return nodes.map((node) => {
    if (node.id === id) {
      return updater(node);
    }
    if (node.children?.length) {
      return {
        ...node,
        children: updateNodeInTree(node.children, id, updater),
      };
    }
    return node;
  });
}

function collectNodeAndDescendants(node) {
  const ids = [node.id];
  node.children?.forEach((child) => ids.push(...collectNodeAndDescendants(child)));
  return ids;
}

function toggleTreeSelection(nodes, selected, id) {
  const node = findNodeById(nodes, id);
  if (!node) return selected;

  const idsToToggle = collectNodeAndDescendants(node);
  const next = new Set(selected);
  const shouldSelect = !idsToToggle.every((itemId) => next.has(itemId));

  idsToToggle.forEach((itemId) => {
    if (shouldSelect) {
      next.add(itemId);
    } else {
      next.delete(itemId);
    }
  });

  return Array.from(next);
}

function getSelectionState(node, selected) {
  const selectedSet = new Set(selected);
  const childStates = (node.children || []).map((child) => getSelectionState(child, selected));

  if (!node.children?.length) {
    return { checked: selectedSet.has(node.id), partially: false };
  }

  const selfSelected = selectedSet.has(node.id);
  const anyChildState = childStates.some((state) => state.checked || state.partially);
  const allChildrenSelected = childStates.every((state) => state.checked);

  if (selfSelected && allChildrenSelected) {
    return { checked: true, partially: false };
  }

  if (selfSelected || anyChildState) {
    return { checked: false, partially: true };
  }

  return { checked: false, partially: false };
}

function flattenRows(nodes, searchTerm = '', depth = 0) {
  const rows = [];
  const visit = (items, currentDepth) => {
    items.forEach((item) => {
      const label = item.label.toLowerCase();
      const search = searchTerm.toLowerCase();
      const childMatches = item.children?.some((child) => child.label.toLowerCase().includes(search)) || false;
      const isVisible = !searchTerm || label.includes(search) || childMatches;
      if (isVisible) {
        rows.push({ ...item, depth: currentDepth });
      }
      const shouldRecurse = Boolean(searchTerm) || item.expanded;
      if (shouldRecurse && item.children?.length) {
        visit(item.children, currentDepth + 1);
      }
    });
  };
  visit(nodes, depth);
  return rows;
}

const TreeNode = memo(function TreeNode({
  node,
  selected,
  onToggleSelection,
  onLoadChildren,
  onToggleExpand,
  showCheckbox,
  showHierarchy,
  searchTerm,
  depth = 0,
}) {
  const label = node.label.toLowerCase();
  const search = searchTerm.toLowerCase();
  const childMatches = node.children?.some((child) => child.label.toLowerCase().includes(search)) || false;
  const isVisible = !searchTerm || label.includes(search) || childMatches;
  const selectionState = getSelectionState(node, selected);
  const { checked, partially } = selectionState;

  if (!isVisible) return null;

  return (
    <div style={{ marginLeft: depth * 16, display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0', minHeight: 32 }}>
      {showCheckbox && (
        <input
          type="checkbox"
          checked={checked}
          ref={(element) => {
            if (element) element.indeterminate = partially;
          }}
          onChange={() => onToggleSelection(node.id)}
        />
      )}
      {node.hasChildren && (
        <button
          type="button"
          onClick={() => {
            if (!node.loadedChildren && !node.children?.length) {
              onLoadChildren(node.id);
            } else {
              onToggleExpand(node.id);
            }
          }}
          style={{ border: '1px solid #d1d5db', borderRadius: 6, background: '#fff', cursor: 'pointer', minWidth: 24 }}
          aria-label={node.expanded ? `Collapse ${node.label}` : `Expand ${node.label}`}
        >
          {node.loadingChildren ? '…' : node.expanded ? '−' : '+'}
        </button>
      )}
      <button
        type="button"
        onClick={() => {
          if (!node.loadedChildren && !node.children?.length) {
            onLoadChildren(node.id);
          } else if (node.hasChildren) {
            onToggleExpand(node.id);
          }
        }}
        style={{
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          textAlign: 'left',
          color: checked ? '#2563eb' : '#111827',
          fontWeight: checked ? 700 : 500,
          padding: 0,
        }}
      >
        {showHierarchy && depth > 0 ? `${'—'.repeat(depth)} ${label}` : label}
        {!showHierarchy && depth > 0 ? label : null}
      </button>
      {node.loadingChildren && <div className="shimmer-row" style={{ marginLeft: 8, width: 56, height: 12, borderRadius: 999 }} />}
    </div>
  );
});

export function HierarchicalSearchableControl({
  title = 'Hierarchical Searchable UI Control',
  description = 'Data-driven, memoized, virtualized, and lazy-loaded selection UI with external-system-friendly loading and empty/error states.',
  fetchNodes = defaultFetchExternalNodes,
  storageKey = 'hierarchical-control-selection',
  persistSelection = true,
  initialShowCheckboxes = true,
  initialShowHierarchy = true,
  emptyStateMessage = 'No items are available right now.',
  errorMessage = 'We could not load the tree from the external system. Please try again.',
  statusMessageOverride = '',
} = {}) {
  const [tree, setTree] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selected, setSelected] = useState([]);
  const [showCheckbox, setShowCheckbox] = useState(initialShowCheckboxes);
  const [showHierarchy, setShowHierarchy] = useState(initialShowHierarchy);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [scrollTop, setScrollTop] = useState(0);
  const rowHeight = 40;
  const viewportHeight = 360;
  const overscan = 8;

  const loadRootData = useCallback(async () => {
    setLoading(true);
    setError('');
    setStatusMessage('');
    try {
      const data = await fetchNodes('root');
      if (!data.length) {
        setStatusMessage('No data is currently available from the remote source.');
        setTree([]);
      } else {
        setTree(data);
      }
    } catch (err) {
      setError(errorMessage);
      setTree([]);
    } finally {
      setLoading(false);
    }
  }, [errorMessage, fetchNodes]);

  useEffect(() => {
    if (persistSelection) {
      const persisted = localStorage.getItem(storageKey);
      if (persisted) {
        try {
          const parsed = JSON.parse(persisted);
          setSelected(parsed);
        } catch {
          // ignore
        }
      }
    }
    loadRootData();
  }, [loadRootData, persistSelection, storageKey]);

  useEffect(() => {
    if (!persistSelection) return;
    localStorage.setItem(storageKey, JSON.stringify(selected));
  }, [persistSelection, selected, storageKey]);

  const loadChildren = useCallback(async (parentId) => {
    if (!tree.length) return;

    setTree((prev) => updateNodeInTree(prev, parentId, (node) => ({
      ...node,
      expanded: true,
      loadingChildren: true,
    })));

    try {
      const children = await fetchNodes(parentId);
      setTree((prev) => updateNodeInTree(prev, parentId, (node) => ({
        ...node,
        expanded: true,
        loadingChildren: false,
        loadedChildren: true,
        children,
      })));
    } catch (err) {
      setTree((prev) => updateNodeInTree(prev, parentId, (node) => ({
        ...node,
        expanded: true,
        loadingChildren: false,
        loadedChildren: true,
        children: [],
      })));
      setError(`Unable to load children for ${parentId}.`);
    }
  }, [fetchNodes, tree.length]);

  useEffect(() => {
    if (!searchTerm || !tree.length) return;

    const pendingIds = [];
    const visit = (nodes) => {
      nodes.forEach((node) => {
        if (node.hasChildren && !node.loadedChildren && !node.children?.length && !node.loadingChildren) {
          pendingIds.push(node.id);
        }
        if (node.children?.length) {
          visit(node.children);
        }
      });
    };

    visit(tree);
    pendingIds.forEach((parentId) => {
      loadChildren(parentId);
    });
  }, [searchTerm, tree, loadChildren]);

  const toggleExpand = useCallback((id) => {
    setTree((prev) => updateNodeInTree(prev, id, (node) => ({ ...node, expanded: !node.expanded })));
  }, []);

  const toggleNodeSelection = useCallback((id) => {
    setSelected((prev) => toggleTreeSelection(tree, prev, id));
  }, [tree]);

  const rows = useMemo(() => flattenRows(tree, searchTerm), [tree, searchTerm]);

  const startIndex = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
  const endIndex = Math.min(rows.length, startIndex + Math.ceil(viewportHeight / rowHeight) + overscan * 2);
  const visibleRows = rows.slice(startIndex, endIndex);
  const totalHeight = Math.max(rows.length * rowHeight, viewportHeight);

  return (
    <div className="component-shell" style={{ maxWidth: 860, margin: '0 auto', padding: 24, fontFamily: 'Arial, sans-serif' }}>
      <div className="component-header">
        <h2 className="component-title">{title}</h2>
        <p className="component-description">{description}</p>
      </div>

      <div className="control-toolbar">
        <label className="control-toggle">
          <input type="checkbox" checked={showCheckbox} onChange={() => setShowCheckbox((value) => !value)} />
          Show checkboxes
        </label>
        <label className="control-toggle">
          <input type="checkbox" checked={showHierarchy} onChange={() => setShowHierarchy((value) => !value)} />
          Show hierarchy
        </label>
      </div>

      <input
        className="control-input"
        value={searchTerm}
        onChange={(event) => setSearchTerm(event.target.value)}
        placeholder="Search items"
      />

      {loading ? (
        <div className="control-panel control-panel--loading">
          <div className="shimmer-row" style={{ height: 14, width: '40%', marginBottom: 10, borderRadius: 999 }} />
          <div className="shimmer-row" style={{ height: 12, width: '70%', marginBottom: 8, borderRadius: 999 }} />
          <div className="shimmer-row" style={{ height: 12, width: '55%', borderRadius: 999 }} />
        </div>
      ) : error ? (
        <div className="control-panel control-panel--error">
          {error}
        </div>
      ) : !rows.length ? (
        <div className="control-panel">
          {statusMessageOverride || statusMessage || emptyStateMessage}
        </div>
      ) : (
        <div
          className="control-panel"
          style={{ height: viewportHeight, overflowY: 'auto' }}
          onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
        >
          <div style={{ height: totalHeight, position: 'relative' }}>
            {visibleRows.map((row, index) => (
              <div key={row.id} style={{ position: 'absolute', top: (startIndex + index) * rowHeight, left: 0, right: 0, height: rowHeight }}>
                <TreeNode
                  node={row}
                  selected={selected}
                  onToggleSelection={toggleNodeSelection}
                  onLoadChildren={loadChildren}
                  onToggleExpand={toggleExpand}
                  showCheckbox={showCheckbox}
                  showHierarchy={showHierarchy}
                  searchTerm={searchTerm}
                  depth={row.depth}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="control-summary">
        <strong>Selected values:</strong> {selected.length ? selected.join(', ') : 'None'}
      </div>
      <div className="control-summary control-summary--secondary">
        <strong>Visible rows:</strong> {rows.length}
      </div>
    </div>
  );
}

export default function App(props) {
  return <HierarchicalSearchableControl {...props} />;
}
