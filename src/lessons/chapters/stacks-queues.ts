import type { AnyLesson } from "../types";

import { deques } from "../deques";
import { queues } from "../queues";
import { stacks } from "../stacks";
import { circularBuffer } from "../circular-buffer";
import { balancedBrackets } from "../balanced-brackets";

/** Built lessons of this chapter, in course order. */
export const LESSONS: AnyLesson[] = [stacks, balancedBrackets, queues, circularBuffer, deques];
