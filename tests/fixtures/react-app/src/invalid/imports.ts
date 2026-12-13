import { describeTone } from "@/valid/format";
import { useToggle } from "@/valid/use-toggle";
import path from "node:path";
import type { Tone } from "@/valid/format";

export const parts: readonly unknown[] = [describeTone, useToggle, path.sep];

export type Mood = Tone;
