/** The full course outline: 14 chapters and 86 lessons. Lessons without a module are "coming soon". */

export type Chapter = { id: string; number: string; title: string };

export type CatalogueEntry = { id: string; title: string; subtitle: string; chapterId: string };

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

type Row = [id: string, title: string, subtitle: string];

const OUTLINE: Record<string, Row[]> = {
    foundations: [
        ["big-o", "Big-O Notation", "How work grows with input size"],
        ["memory", "Memory & Pointers", "Where values actually live"],
        ["recursion", "Recursion", "Solving a problem with a smaller copy of itself"],
        ["divide-and-conquer", "Divide & Conquer", "Split, solve the parts, combine"],
    ],
    arrays: [
        ["arrays", "Arrays", "Numbered slots side by side"],
        ["dynamic-arrays", "Dynamic Arrays", "Growing by doubling"],
        ["two-pointers", "Two Pointers", "Walk inward from both ends"],
        ["sliding-window", "Sliding Window", "A range that moves without restarting"],
        ["prefix-sums", "Prefix Sums", "Any range total in one subtraction"],
        ["maximum-subarray", "Maximum Subarray", "Best run of numbers in one pass"],
        ["merge-intervals", "Merge Intervals", "Combine ranges that overlap"],
        ["pattern-matching", "Pattern Matching", "Finding a word inside text"],
        ["kmp", "KMP Search", "Matching without stepping back"],
        ["matrices", "2D Arrays", "Rows and columns in memory"],
    ],
    "linked-lists": [
        ["linked-lists", "Singly Linked Lists", "Nodes that point to the next one"],
        ["doubly-linked-lists", "Doubly Linked Lists", "Links in both directions"],
        ["fast-slow", "Fast & Slow Pointers", "Two runners at different speeds"],
        ["reversing-a-list", "Reversing a List", "Flip every arrow in place"],
        ["merge-sorted-lists", "Merging Sorted Lists", "Zip two ordered chains together"],
        ["lru-cache", "LRU Cache", "Forget whatever was used longest ago"],
    ],
    "stacks-queues": [
        ["stacks", "Stacks", "Last in, first out"],
        ["balanced-brackets", "Balanced Brackets", "Checking that every opener closes"],
        ["queues", "Queues", "First in, first out"],
        ["circular-buffer", "Circular Buffer", "A queue that wraps around"],
        ["deques", "Deques", "Add and remove at both ends"],
        ["monotonic-stack", "Monotonic Stack", "Next greater element in one pass"],
        ["monotonic-queue", "Monotonic Queue", "Window maximum without rescanning"],
    ],
    hashing: [
        ["hash-tables", "Hash Tables", "Jump straight to a key's bucket"],
        ["collision-handling", "Collision Handling", "When two keys want one bucket"],
        ["resizing", "Resizing & Rehashing", "Growing before buckets overflow"],
        ["sets-and-maps", "Sets & Maps", "Membership and lookups by key"],
        ["bloom-filters", "Bloom Filters", "Probably yes, definitely no"],
    ],
    trees: [
        ["binary-trees", "Binary Trees", "Each node has up to two children"],
        ["tree-traversals", "Tree Traversals", "Visiting every node in an order"],
        ["lowest-common-ancestor", "Lowest Common Ancestor", "Where two paths meet"],
        ["binary-search-trees", "Binary Search Trees", "Smaller left, larger right"],
        ["bst-deletion", "BST Deletion", "Removing a node without breaking order"],
        ["balanced-trees", "Balanced Trees", "Keeping height in check with rotations"],
        ["tries", "Tries", "Words stored letter by letter"],
        ["segment-trees", "Segment Trees", "Range answers in log time"],
    ],
    heaps: [
        ["binary-heaps", "Binary Heaps", "The smallest item always on top"],
        ["building-a-heap", "Building a Heap", "Heapify a whole array at once"],
        ["priority-queues", "Priority Queues", "Serve the most urgent first"],
        ["top-k", "Top-K Problems", "Keep only the best k"],
        ["median-of-a-stream", "Median of a Stream", "Two heaps balanced in the middle"],
        ["heap-sort", "Heap Sort", "Sorting by repeated removal"],
    ],
    graphs: [
        ["graph-representation", "Graph Representation", "Lists and matrices of edges"],
        ["breadth-first-search", "Breadth-First Search", "Explore in rings by distance"],
        ["depth-first-search", "Depth-First Search", "Go deep, then backtrack"],
        ["connected-components", "Connected Components", "Islands in a graph"],
        ["cycle-detection", "Cycle Detection", "Finding a loop back"],
        ["topological-sort", "Topological Sort", "Order tasks by dependency"],
        [
            "strongly-connected-components",
            "Strongly Connected Components",
            "Groups that reach each other",
        ],
        ["shortest-paths", "Shortest Paths", "Dijkstra and weighted distance"],
        ["bellman-ford", "Bellman–Ford", "Shortest paths with negative edges"],
        ["floyd-warshall", "Floyd–Warshall", "Every pair at once"],
        ["union-find", "Union-Find", "Merging groups quickly"],
        [
            "minimum-spanning-trees",
            "Minimum Spanning Trees",
            "Connect everything for the least cost",
        ],
        ["prims-algorithm", "Prim’s Algorithm", "Grow a cheap tree one edge at a time"],
    ],
    "sorting-searching": [
        ["binary-search", "Binary Search", "Halve the sorted range each look"],
        [
            "binary-search-on-answer",
            "Binary Search on the Answer",
            "Search a range of possible answers",
        ],
        ["simple-sorts", "Simple Sorts", "Select the smallest, insert in place"],
        ["merge-sort", "Merge Sort", "Split, sort halves, merge"],
        ["quick-sort", "Quick Sort", "Partition around a pivot"],
        ["quickselect", "Quickselect", "The k-th item without full sorting"],
        ["counting-radix-sort", "Counting & Radix Sort", "Sorting without comparisons"],
        ["stability-and-limits", "Stability & the Sorting Limit", "Why n log n is the floor"],
    ],
    greedy: [
        ["interval-scheduling", "Interval Scheduling", "Fit the most meetings in a day"],
        ["huffman-coding", "Huffman Coding", "Short codes for common letters"],
        ["when-greedy-fails", "When Greedy Fails", "The locally best choice can lose"],
    ],
    backtracking: [
        ["subsets", "Subsets", "Take it or leave it, for every item"],
        ["permutations", "Permutations", "Every possible ordering"],
        ["n-queens", "N-Queens", "Place queens that never attack"],
        ["maze", "Solving a Maze", "Try a path, back up at dead ends"],
    ],
    "dynamic-programming": [
        ["memoization", "Memoization", "Remember answers you already worked out"],
        ["tabulation", "Tabulation", "Fill a table from small to big"],
        ["grid-paths", "Grid Paths", "Count routes cell by cell"],
        ["knapsack", "Knapsack", "Best value under a weight limit"],
        ["coin-change", "Coin Change", "Fewest coins for an amount"],
        ["longest-increasing-subsequence", "Longest Increasing Subsequence", "The longest climb"],
        ["sequences", "Sequences", "Common subsequences of two strings"],
        ["edit-distance", "Edit Distance", "Fewest edits from one word to another"],
    ],
    bits: [
        ["bits-and-masks", "Bits & Masks", "Switches you can flip with logic"],
        ["bit-tricks", "Bit Tricks", "Clever one-line operations"],
        ["bitsets", "Bitsets", "Sets packed into integers"],
    ],
    "hard-problems": [["p-vs-np", "P vs NP", "Easy to check, hard to find"]],
};

export const CATALOGUE: CatalogueEntry[] = CHAPTERS.flatMap(chapter =>
    OUTLINE[chapter.id].map(([id, title, subtitle]) => ({
        id,
        title,
        subtitle,
        chapterId: chapter.id,
    }))
);
