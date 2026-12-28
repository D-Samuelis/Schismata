// apps/web/src/layout/Explorer.tsx

import { NavLink, Text } from "@mantine/core";
import { IconFile, IconFolderOpen } from "@tabler/icons-react";
import { useNavigate } from "react-router-dom";
import { AUTOMATON_MODES } from "../config/automatonModes";

export function Explorer({ active }: { active: string }) {
  const navigate = useNavigate();
  return (
    <aside className="w-52 shrink-0 overflow-auto border-r border-[var(--sc-border)] bg-[var(--sc-surface)]">
      <Text size="xs" fw={700} c="dimmed" p="xs">EXPLORER</Text>
      <NavLink label="Workspace" defaultOpened leftSection={<IconFolderOpen size={16} />} childrenOffset={16}>
        {Object.keys(AUTOMATON_MODES).map((id) => (
          <NavLink key={id} label={`untitled.${id}`} leftSection={<IconFile size={16} />} active={id === active} onClick={() => navigate(`/${id}`)} />
        ))}
      </NavLink>
    </aside>
  );
}
