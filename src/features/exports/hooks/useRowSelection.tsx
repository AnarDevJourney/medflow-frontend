import type { TableProps } from "antd";
import { useMemo, useState, type Key, type ReactNode } from "react";

// Ticked rows for "Export → selected rows". The selection survives paging
// (tick on page 1 and 3), and is dropped when the filters change: the
// export applies the filters too, so old ticks would silently fall out.
//
// `resetKey` = the filters (without page / size), e.g. JSON.stringify(...)
export function useRowSelection<T extends object>(enabled: boolean, resetKey: string) {
  // Ticks belong to the filters they were made under; new filters → none
  const [state, setState] = useState<{ for: string; keys: Key[] }>({
    for: resetKey,
    keys: [],
  });
  const keys = useMemo(
    () => (state.for === resetKey ? state.keys : []),
    [state, resetKey],
  );
  const setKeys = (next: Key[]) => setState({ for: resetKey, keys: next });

  const rowSelection = useMemo<TableProps<T>["rowSelection"]>(
    () =>
      enabled
        ? {
            selectedRowKeys: keys,
            onChange: (next) => setKeys(next),
            preserveSelectedRowKeys: true,
            columnWidth: 44,
            // A click on the box must not also open the row
            renderCell: (_checked, _record, _index, node: ReactNode) => (
              <span
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => e.stopPropagation()}
                role="presentation"
              >
                {node}
              </span>
            ),
          }
        : undefined,
    // setKeys only closes over resetKey
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [enabled, keys, resetKey],
  );

  return {
    selectedIds: useMemo(() => keys.map(String), [keys]),
    rowSelection,
    clear: () => setKeys([]),
  };
}
