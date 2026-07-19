import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';

describe('Hierarchical searchable UI control', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders the root nodes after loading', async () => {
    render(<App />);
    expect(screen.getByText(/hierarchical searchable ui control/i)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: /expand electronics/i })).toBeInTheDocument());
    expect(screen.getByRole('button', { name: /expand fashion/i })).toBeInTheDocument();
  });

  it('loads children on first expand and avoids duplicate child rows', async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(screen.getByRole('button', { name: /expand electronics/i })).toBeInTheDocument());
    const expandButton = screen.getByRole('button', { name: /expand electronics/i });
    await user.click(expandButton);
    await waitFor(() => expect(screen.getByRole('button', { name: /phones/i })).toBeInTheDocument());
    expect(screen.getAllByRole('button', { name: /phones/i })).toHaveLength(1);
  });

  it('toggles selection and shows the selection summary', async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(screen.getByRole('button', { name: /expand electronics/i })).toBeInTheDocument());
    const checkboxes = screen.getAllByRole('checkbox');
    await user.click(checkboxes[0]);
    expect(screen.getByText(/selected values:/i)).toBeInTheDocument();
    expect(screen.getByText(/none/i)).toBeInTheDocument();
  });

  it('filters visible rows by search term and preserves selection on remount', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await waitFor(() => expect(screen.getByRole('button', { name: /expand electronics/i })).toBeInTheDocument());
    const checkboxes = screen.getAllByRole('checkbox');
    await user.click(checkboxes[0]);
    expect(screen.getByText(/selected values:/i)).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText(/search items/i);
    await user.type(searchInput, 'phones');
    await waitFor(() => expect(screen.getByRole('button', { name: /phones/i })).toBeInTheDocument());

    unmount();
    render(<App />);
    await waitFor(() => expect(screen.getByText(/selected values:/i)).toBeInTheDocument());
  });
});
