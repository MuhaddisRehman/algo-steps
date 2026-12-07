import type { AnyLesson } from "../types";

import { queues } from "../queues";
import { stacks } from "../stacks";
import { balancedBrackets } from "../balanced-brackets";

/** Built lessons of this chapter, in course order. */
export const LESSONS: AnyLesson[] = [stacks, balancedBrackets, queues];
