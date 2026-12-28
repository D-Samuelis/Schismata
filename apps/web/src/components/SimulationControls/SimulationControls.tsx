// apps/web/src/components/SimulationControls/SimulationControls.tsx

import { Group, ActionIcon, Slider, Text, TextInput } from "@mantine/core";
import {
  IconPlayerPlay,
  IconPlayerPause,
  IconPlayerSkipForward,
  IconRefresh,
} from "@tabler/icons-react";

import type { Status } from "../../simulation/simulationStore";

interface SimulationControlsProps {
  status: Status;
  accepted?: boolean;
  errors: string[];
  input: string;
  onInputChange: (v: string) => void;
  onStep: () => void;
  onPlay: () => void;
  onPause: () => void;
  onReset: () => void;
  speed: number;
  onSpeedChange: (v: number) => void;
}

export function SimulationControls({
  status,
  accepted,
  errors,
  input,
  onInputChange,
  onStep,
  onPlay,
  onPause,
  onReset,
  speed,
  onSpeedChange,
}: SimulationControlsProps) {
  return (
    <Group gap="xs" justify="center" mt={4}>
      <TextInput
        placeholder={'e.g. "0110"'}
        aria-label="Input word"
        value={input}
        onChange={(e) => onInputChange(e.currentTarget.value)}
        w={160}
      />
      <ActionIcon onClick={onStep} disabled={status === "running"}>
        <IconPlayerSkipForward />
      </ActionIcon>
      {status === "running" ? (
        <ActionIcon onClick={onPause}>
          <IconPlayerPause />
        </ActionIcon>
      ) : (
        <ActionIcon onClick={onPlay}>
          <IconPlayerPlay />
        </ActionIcon>
      )}
      <ActionIcon onClick={onReset}>
        <IconRefresh />
      </ActionIcon>
      <Text size="sm">Speed</Text>
      <Slider value={speed} onChange={onSpeedChange} min={1} max={10} w={120} />
      {accepted !== undefined && (
        <Text size="sm" fw={700}>{accepted ? "Accepted" : "Rejected"}</Text>
      )}
      {errors.length > 0 && (
        <Text size="sm" c="red" title={errors.join("\n")}>
          {errors[0]}
          {errors.length > 1 && ` (+${errors.length - 1} more)`}
        </Text>
      )}
    </Group>
  );
}
