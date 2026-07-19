# UI Controls Design

A React-based hierarchical selection control with searchable nodes, nested selection, lazy loading, virtualization, memoization, persistence, and configurable UI behavior.

## Features
- Recursive hierarchical tree with selectable nodes
- Partial selection and full selection propagation
- Search filtering across visible tree content
- Configurable checkbox and hierarchy display modes
- Persisted selection state via localStorage
- Lazy-loaded children with shimmer loading states and empty/error messaging
- Memoized tree rendering and virtualized viewport rendering for larger datasets

## Run locally
```bash
npm install
npm run dev
```

## Test
```bash
npm test
```

## Example usage
```jsx
import { HierarchicalSearchableControl } from './App';

export default function Demo() {
  return (
    <HierarchicalSearchableControl
      title="Catalog picker"
      description="Select catalog items across multiple levels."
    />
  );
}
```
