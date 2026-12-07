/** The full course outline: 14 chapters and 86 lessons. Lessons without a module are "coming soon". */

export type Chapter = { id: string; number: string; title: string };

export type CatalogueEntry = {
    id: string;
    /** Number of steps in the lesson, so the sidebar and finder need no lesson code. */
    stepCount: number;
    title: string;
    subtitle: string;
    chapterId: string;
};

export const CHAPTERS: Chapter[] = [
    { id: "foundations", number: "01", title: "Foundations" },
    { id: "arrays", number: "02", title: "Arrays & Strings" },
    { id: "linked-lists", number: "03", title: "Linked Lists" },
    { id: "stacks-queues", number: "04", title: "Stacks & Queues" },
    { id: "hashing", number: "05", title: "Hashing" },
    { id: "trees", number: "06", title: "Trees" },
    { id: "heaps", number: "07", title: "Heaps" },
    { id: "graphs", number: "08", title: "Graphs" },
    { id: "sorting-searching", number: "09", title: "Sorting & Searching" },
    { id: "greedy", number: "10", title: "Greedy Algorithms" },
    { id: "backtracking", number: "11", title: "Backtracking" },
    { id: "dynamic-programming", number: "12", title: "Dynamic Programming" },
    { id: "bits", number: "13", title: "Bit Manipulation" },
    { id: "hard-problems", number: "14", title: "Hard Problems" },
];

type Row = [id: string, stepCount: number, title: string, subtitle: string];

const OUTLINE: Record<string, Row[]> = {
    foundations: [
        ["big-o", 7, "Big-O Notation", "How work grows with input size"],
        ["memory", 7, "Memory & Pointers", "Where values actually live"],
        ["recursion", 7, "Recursion", "Solving a problem with a smaller copy of itself"],
        ["divide-and-conquer", 7, "Divide & Conquer", "Split, solve the parts, combine"],
    ],
    arrays: [
        ["arrays", 6, "Arrays", "Numbered slots side by side"],
        ["dynamic-arrays", 7, "Dynamic Arrays", "Growing by doubling"],
        ["two-pointers", 6, "Two Pointers", "Walk inward from both ends"],
        ["sliding-window", 6, "Sliding Window", "A range that moves without restarting"],
        ["prefix-sums", 6, "Prefix Sums", "Any range total in one subtraction"],
        ["maximum-subarray", 6, "Maximum Subarray", "Best run of numbers in one pass"],
        ["merge-intervals", 6, "Merge Intervals", "Combine ranges that overlap"],
        ["pattern-matching", 6, "Pattern Matching", "Finding a word inside text"],
        ["kmp", 6, "KMP Search", "Matching without stepping back"],
        ["matrices", 5, "2D Arrays", "Rows and columns in memory"],
    ],
    "linked-lists": [
        ["linked-lists", 7, "Singly Linked Lists", "Nodes that point to the next one"],
        ["doubly-linked-lists", 6, "Doubly Linked Lists", "Links in both directions"],
        ["fast-slow", 7, "Fast & Slow Pointers", "Two runners at different speeds"],
        ["reversing-a-list", 8, "Reversing a List", "Flip every arrow in place"],
        ["merge-sorted-lists", 6, "Merging Sorted Lists", "Zip two ordered chains together"],
        ["lru-cache", 6, "LRU Cache", "Forget whatever was used longest ago"],
    ],
    "stacks-queues": [
        ["stacks", 6, "Stacks", "Last in, first out"],
        ["balanced-brackets", 6, "Balanced Brackets", "Checking that every opener closes"],
        ["queues", 6, "Queues", "First in, first out"],
        ["circular-buffer", 6, "Circular Buffer", "A queue that wraps around"],
        ["deques", 8, "Deques", "Add and remove at both ends"],
        ["monotonic-stack", 8, "Monotonic Stack", "Next greater element in one pass"],
        ["monotonic-queue", 6, "Monotonic Queue", "Window maximum without rescanning"],
    ],
    hashing: [
        ["hash-tables", 6, "Hash Tables", "Jump straight to a key's bucket"],
        ["collision-handling", 6, "Collision Handling", "When two keys want one bucket"],
        ["resizing", 5, "Resizing & Rehashing", "Growing before buckets overflow"],
        ["sets-and-maps", 6, "Sets & Maps", "Membership and lookups by key"],
        ["bloom-filters", 6, "Bloom Filters", "Probably yes, definitely no"],
    ],
    trees: [
        ["binary-trees", 6, "Binary Trees", "Each node has up to two children"],
        ["tree-traversals", 5, "Tree Traversals", "Visiting every node in an order"],
        ["lowest-common-ancestor", 6, "Lowest Common Ancestor", "Where two paths meet"],
        ["binary-search-trees", 6, "Binary Search Trees", "Smaller left, larger right"],
        ["bst-deletion", 6, "BST Deletion", "Removing a node without breaking order"],
        ["balanced-trees", 6, "Balanced Trees", "Keeping height in check with rotations"],
        ["tries", 6, "Tries", "Words stored letter by letter"],
        ["segment-trees", 6, "Segment Trees", "Range answers in log time"],
    ],
    heaps: [
        ["binary-heaps", 6, "Binary Heaps", "The smallest item always on top"],
        ["building-a-heap", 6, "Building a Heap", "Heapify a whole array at once"],
        ["priority-queues", 6, "Priority Queues", "Serve the most urgent first"],
        ["top-k", 6, "Top-K Problems", "Keep only the best k"],
        ["median-of-a-stream", 6, "Median of a Stream", "Two heaps balanced in the middle"],
        ["heap-sort", 6, "Heap Sort", "Sorting by repeated removal"],
    ],
    graphs: [
        ["graph-representation", 6, "Graph Representation", "Lists and matrices of edges"],
        ["breadth-first-search", 5, "Breadth-First Search", "Explore in rings by distance"],
        ["depth-first-search", 6, "Depth-First Search", "Go deep, then backtrack"],
        ["connected-components", 5, "Connected Components", "Islands in a graph"],
        ["cycle-detection", 5, "Cycle Detection", "Finding a loop back"],
        ["topological-sort", 6, "Topological Sort", "Order tasks by dependency"],
        [
            "strongly-connected-components",
            7,
            "Strongly Connected Components",
            "Groups that reach each other",
        ],
        ["shortest-paths", 6, "Shortest Paths", "Dijkstra and weighted distance"],
        ["bellman-ford", 6, "Bellman–Ford", "Shortest paths with negative edges"],
        ["floyd-warshall", 6, "Floyd–Warshall", "Every pair at once"],
        ["union-find", 6, "Union-Find", "Merging groups quickly"],
        [
            "minimum-spanning-trees",
            5,
            "Minimum Spanning Trees",
            "Connect everything for the least cost",
        ],
        ["prims-algorithm", 6, "Prim’s Algorithm", "Grow a cheap tree one edge at a time"],
    ],
    "sorting-searching": [
        ["binary-search", 7, "Binary Search", "Halve the sorted range each look"],
        [
            "binary-search-on-answer",
            6,
            "Binary Search on the Answer",
            "Search a range of possible answers",
        ],
        ["simple-sorts", 8, "Simple Sorts", "Select the smallest, insert in place"],
        ["merge-sort", 6, "Merge Sort", "Split, sort halves, merge"],
        ["quick-sort", 6, "Quick Sort", "Partition around a pivot"],
        ["quickselect", 6, "Quickselect", "The k-th item without full sorting"],
        ["counting-radix-sort", 8, "Counting & Radix Sort", "Sorting without comparisons"],
        ["stability-and-limits", 7, "Stability & the Sorting Limit", "Why n log n is the floor"],
    ],
    greedy: [
        ["interval-scheduling", 6, "Interval Scheduling", "Fit the most meetings in a day"],
        ["huffman-coding", 6, "Huffman Coding", "Short codes for common letters"],
        ["when-greedy-fails", 6, "When Greedy Fails", "The locally best choice can lose"],
    ],
    backtracking: [
        ["subsets", 5, "Subsets", "Take it or leave it, for every item"],
        ["permutations", 7, "Permutations", "Every possible ordering"],
        ["n-queens", 6, "N-Queens", "Place queens that never attack"],
        ["maze", 6, "Solving a Maze", "Try a path, back up at dead ends"],
    ],
    "dynamic-programming": [
        ["memoization", 6, "Memoization", "Remember answers you already worked out"],
        ["tabulation", 6, "Tabulation", "Fill a table from small to big"],
        ["grid-paths", 6, "Grid Paths", "Count routes cell by cell"],
        ["knapsack", 6, "Knapsack", "Best value under a weight limit"],
        ["coin-change", 6, "Coin Change", "Fewest coins for an amount"],
        [
            "longest-increasing-subsequence",
            6,
            "Longest Increasing Subsequence",
            "The longest climb",
        ],
        ["sequences", 6, "Sequences", "Common subsequences of two strings"],
        ["edit-distance", 5, "Edit Distance", "Fewest edits from one word to another"],
    ],
    bits: [
        ["bits-and-masks", 6, "Bits & Masks", "Switches you can flip with logic"],
        ["bit-tricks", 7, "Bit Tricks", "Clever one-line operations"],
        ["bitsets", 6, "Bitsets", "Sets packed into integers"],
    ],
    "hard-problems": [["p-vs-np", 6, "P vs NP", "Easy to check, hard to find"]],
};

export const CATALOGUE: CatalogueEntry[] = CHAPTERS.flatMap(chapter =>
    OUTLINE[chapter.id].map(([id, stepCount, title, subtitle]) => ({
        id,
        stepCount,
        title,
        subtitle,
        chapterId: chapter.id,
    }))
);
