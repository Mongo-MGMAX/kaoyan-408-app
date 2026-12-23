import type { Lab } from "../practical";

const listHeader =
  "#include <stdio.h>\n#include <stdlib.h>\ntypedef struct Node { int data; struct Node *next; } Node;\n";

const algo15: Lab = {
  id: "algo-15",
  title: "单链表倒数第 k 个结点",
  word: "while",
  prompt:
    "给定带头结点的单链表 head（数据域均为非负整数，链表可能为空）和整数 k。要求仅通过一次顺序遍历查找倒数第 k 个结点并返回其数据域；若 k ≤ 0 或链表长度小于 k，返回 -1。不得修改链表结构，不得额外申请与表长成比例的存储空间。输入 n k（0 ≤ n ≤ 10000）及 n 个非负整数，驱动程序构造带头结点单链表并输出 findLastK(head, k) 的返回值。请写出设计思想、函数实现与时空复杂度。",
  question: "链表含 5 个结点 10→20→30→40→50，查倒数第 2 个结点时，快指针应先向前走几步？",
  right: "2 步",
  wrong: "3 步",
  anchor: "fast = fast->next",
  why: "使用快慢双指针同步定位：快指针先从首元结点出发前进 k 步（途中遇空则说明表长不足 k，返回 -1），随后快慢指针同步每次前进一步。快指针到达表尾空指针时，慢指针恰好落后 k 步，落在倒数第 k 个结点上。",
  task: "分别把 k 改成 1、n、n+1 和 0，并测试空表，观察快指针提前触空与同步推进的边界。",
  cost: "两个指针至多各扫描链表一次，时间复杂度 O(n)，辅助空间复杂度 O(1)。",
  pre: listHeader,
  stub: "int findLastK(Node *head, int k)",
  solution: String.raw`int findLastK(Node *head, int k) {
    if (!head || k <= 0) return -1;
    Node *fast = head->next, *slow = head->next;
    for (int i = 0; i < k; i++) {
        if (!fast) return -1;
        fast = fast->next;
    }
    while (fast) {
        fast = fast->next;
        slow = slow->next;
    }
    return slow->data;
}`,
  driver: String.raw`
int main(void) {
    int n, k;
    if (scanf("%d%d", &n, &k) != 2 || n < 0 || n > 10000) return 1;
    static Node nodes[10000];
    Node dummy = {0, NULL};
    Node *tail = &dummy;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &nodes[i].data) != 1 || nodes[i].data < 0) return 1;
        nodes[i].next = NULL;
        tail->next = &nodes[i];
        tail = &nodes[i];
    }
    printf("%d\n", findLastK(&dummy, k));
    return 0;
}`,
  cases: [
    ["5 2\n10 20 30 40 50", "40"],
    ["4 1\n7 3 9 2", "2"],
    ["4 4\n7 3 9 2", "7"],
    ["3 4\n1 2 3", "-1"],
    ["0 1", "-1"],
    ["3 0\n5 8 13", "-1"],
  ],
};

const algo16: Lab = {
  id: "algo-16",
  title: "单链表原地首尾交错重排",
  word: "while",
  prompt:
    "给定带头结点的单链表 head，其结点序列为 L0→L1→…→Ln-1（0 ≤ n ≤ 10000）。要求原地将链表重排为 L0→Ln-1→L1→Ln-2→… 的形式，不得申请新结点、不得修改结点 data，辅助空间复杂度须为 O(1)。输入 n 及 n 个整数，驱动程序输出重排后的结点序列，空链输出 EMPTY。请写出设计思想、函数实现与时空复杂度。",
  question: "对 1→2→3→4→5 原地重排时，断开后半段逆置得到的第二条链是什么？",
  right: "5→4",
  wrong: "5→4→3",
  anchor: "slow->next = NULL",
  why: "分三步完成：先用快慢指针找到中点（前半段长度为 ceil(n/2)，后半段为 floor(n/2)）并断开；再对后半段原地逆置；最后将逆置后的后半段结点依次交错插入前半段相邻结点之间。",
  task: "分别测试奇数长度、偶数长度、单结点和两结点链表，画出断开中点与交错合并时的指针变化。",
  cost: "找中点、逆置后半段、交错合并均线性扫描一次，时间复杂度 O(n)，辅助空间复杂度 O(1)。",
  pre: listHeader,
  stub: "void reorderList(Node *head)",
  solution: String.raw`void reorderList(Node *head) {
    if (!head || !head->next || !head->next->next) return;
    Node *slow = head->next, *fast = head->next;
    while (fast->next && fast->next->next) {
        slow = slow->next;
        fast = fast->next->next;
    }
    Node *cur = slow->next, *prev = NULL;
    slow->next = NULL;
    while (cur) {
        Node *nxt = cur->next;
        cur->next = prev;
        prev = cur;
        cur = nxt;
    }
    Node *p = head->next, *q = prev;
    while (q) {
        Node *pn = p->next, *qn = q->next;
        p->next = q;
        q->next = pn;
        p = pn;
        q = qn;
    }
}`,
  driver: String.raw`
int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 10000) return 1;
    static Node nodes[10000];
    Node dummy = {0, NULL};
    Node *tail = &dummy;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &nodes[i].data) != 1) return 1;
        nodes[i].next = NULL;
        tail->next = &nodes[i];
        tail = &nodes[i];
    }
    reorderList(&dummy);
    Node *p = dummy.next;
    if (n == 0) {
        if (p != NULL) return 2;
        puts("EMPTY");
        return 0;
    }
    for (int i = 0; i < n; i++) {
        if (!p) return 2;
        if (i) putchar(' ');
        printf("%d", p->data);
        p = p->next;
    }
    putchar('\n');
    return p != NULL ? 3 : 0;
}`,
  cases: [
    ["5\n1 2 3 4 5", "1 5 2 4 3"],
    ["6\n10 20 30 40 50 60", "10 60 20 50 30 40"],
    ["0", "EMPTY"],
    ["1\n42", "42"],
    ["2\n-5 9", "-5 9"],
    ["7\n-3 0 5 -3 8 0 1", "-3 1 0 0 5 8 -3"],
  ],
};

const algo17: Lab = {
  id: "algo-17",
  title: "删除单链表中绝对值重复的结点",
  word: "while",
  prompt:
    "给定带头结点的单链表 head，共含 n 个结点（0 ≤ n ≤ 10000），且每个结点的数据域满足 |data| ≤ n。要求时间尽可能高效：对于绝对值相等的结点，仅保留第一次出现的结点，删除其余重复结点。链表结点由 malloc 动态分配，删除结点时需用 free 释放内存。输入 n 及 n 个整数，驱动程序输出去重后的序列，空链输出 EMPTY。请写出设计思想、函数实现与时空复杂度。",
  question: "序列 3→-5→5→-3→2 去重后保留哪几个结点？",
  right: "3→-5→2",
  wrong: "-3→5→2",
  anchor: "if (seen[v])",
  why: "以空间换时间：由于 |data| ≤ n，申请长度为 n+1 的标记数组 seen 记录各绝对值是否已出现。用前驱指针 prev 顺序扫描，若 |cur->data| 已出现则摘除并释放 cur，否则置标记并推进 prev。",
  task: "测试全同绝对值、含 0 与边界值 ±n、全部互异及空链，确认被删结点已正确摘链且前驱不漏跳。",
  cost: "单次遍历链表，时间复杂度 O(n)；辅助标记数组长度为 n+1，辅助空间复杂度 O(n)。",
  pre: listHeader,
  stub: "void dedupAbs(Node *head, int n)",
  solution: String.raw`void dedupAbs(Node *head, int n) {
    if (!head || n < 0) return;
    unsigned char *seen = (unsigned char *)calloc((size_t)(n + 1), 1);
    if (!seen) exit(1);
    Node *prev = head;
    while (prev->next) {
        Node *cur = prev->next;
        int v = cur->data < 0 ? -cur->data : cur->data;
        if (seen[v]) {
            prev->next = cur->next;
            free(cur);
        } else {
            seen[v] = 1;
            prev = cur;
        }
    }
    free(seen);
}`,
  driver: String.raw`
int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 10000) return 1;
    Node dummy = {0, NULL};
    Node *tail = &dummy;
    for (int i = 0; i < n; i++) {
        Node *node = (Node *)malloc(sizeof(Node));
        if (!node || scanf("%d", &node->data) != 1) return 1;
        if (node->data < -n || node->data > n) return 1;
        node->next = NULL;
        tail->next = node;
        tail = node;
    }
    dedupAbs(&dummy, n);
    Node *p = dummy.next;
    if (!p) {
        puts("EMPTY");
    } else {
        int first = 1;
        while (p) {
            if (!first) putchar(' ');
            printf("%d", p->data);
            first = 0;
            Node *nxt = p->next;
            free(p);
            p = nxt;
        }
        putchar('\n');
    }
    return 0;
}`,
  cases: [
    ["6\n3 -5 5 -3 2 -2", "3 -5 2"],
    ["5\n0 -5 0 5 -1", "0 -5 -1"],
    ["4\n-4 4 -4 4", "-4"],
    ["5\n-1 2 -3 4 -5", "-1 2 -3 4 -5"],
    ["0", "EMPTY"],
    ["1\n-1", "-1"],
  ],
};

const algo18: Lab = {
  id: "algo-18",
  title: "两无环单链表的首个公共后缀结点",
  word: "while",
  prompt:
    "给定两个带头结点的无环单链表 head1 和 head2，它们可能在尾部共享一段公共后缀（结点指针地址相同，而非仅数值相同）。请在 O(len1 + len2) 时间、O(1) 辅助空间内找出两个链表的首个公共结点指针；若无公共后缀，返回 NULL。不得修改链表结构。输入 m n c（各自独有前缀长度与公共后缀长度，0 ≤ m,n,c ≤ 5000）及对应结点值，驱动程序从返回指针起输出至表尾（NULL 输出 NONE）。请写出设计思想、函数实现与时空复杂度。",
  question: "两条链表各自独有前缀的结点值恰好相同，判断公共结点应比较什么？",
  right: "结点指针地址（p == q）",
  wrong: "结点数据域（p->data == q->data）",
  anchor: "p != q",
  why: "公共后缀意味着从交点到表尾长度完全一致。先各自遍历求出表长 len1、len2，让较长链表的指针先走 |len1 - len2| 步实现尾端对齐，随后双指针同步前进，首次满足 p == q 即为首个公共结点（或同为空）。",
  task: "构造独有前缀含相同数值的样例、一条链完全是另一条后缀的样例以及无交点样例，验证指针地址判等。",
  cost: "求表长与同步扫描均至多遍历两表各一次，时间复杂度 O(len1 + len2)，辅助空间复杂度 O(1)。",
  pre: listHeader,
  stub: "Node *findCommonSuffix(Node *head1, Node *head2)",
  solution: String.raw`Node *findCommonSuffix(Node *head1, Node *head2) {
    if (!head1 || !head2) return NULL;
    int len1 = 0, len2 = 0;
    for (Node *p = head1->next; p; p = p->next) len1++;
    for (Node *q = head2->next; q; q = q->next) len2++;
    Node *p = head1->next, *q = head2->next;
    while (len1 > len2) { p = p->next; len1--; }
    while (len2 > len1) { q = q->next; len2--; }
    while (p && q && p != q) {
        p = p->next;
        q = q->next;
    }
    return p;
}`,
  driver: String.raw`
int main(void) {
    int m, n, c;
    if (scanf("%d%d%d", &m, &n, &c) != 3 || m < 0 || n < 0 || c < 0 || m > 5000 || n > 5000 || c > 5000) return 1;
    static Node a[5000], b[5000], s[5000];
    Node h1 = {0, NULL}, h2 = {0, NULL};
    Node *t1 = &h1, *t2 = &h2;
    for (int i = 0; i < m; i++) {
        if (scanf("%d", &a[i].data) != 1) return 1;
        a[i].next = NULL;
        t1->next = &a[i];
        t1 = &a[i];
    }
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &b[i].data) != 1) return 1;
        b[i].next = NULL;
        t2->next = &b[i];
        t2 = &b[i];
    }
    for (int i = 0; i < c; i++) {
        if (scanf("%d", &s[i].data) != 1) return 1;
        s[i].next = (i + 1 < c) ? &s[i + 1] : NULL;
    }
    if (c > 0) {
        t1->next = &s[0];
        t2->next = &s[0];
    }
    Node *ans = findCommonSuffix(&h1, &h2);
    if (!ans) {
        puts("NONE");
    } else {
        int first = 1;
        while (ans) {
            if (!first) putchar(' ');
            printf("%d", ans->data);
            first = 0;
            ans = ans->next;
        }
        putchar('\n');
    }
    return 0;
}`,
  cases: [
    ["4 2 3\n1 2 3 4\n8 9\n5 6 7", "5 6 7"],
    ["2 2 2\n7 9\n7 9\n10 20", "10 20"],
    ["3 3 0\n1 2 3\n1 2 3", "NONE"],
    ["0 3 2\n1 2 3\n4 5", "4 5"],
    ["0 0 3\n-1 0 1", "-1 0 1"],
    ["3 0 0\n10 20 30", "NONE"],
  ],
};

const algo19: Lab = {
  id: "algo-19",
  title: "合并两递减链表为递增有序链表",
  word: "while",
  prompt:
    "给定两个无头结点的递减有序（非递增）单链表 a 和 b（长度分别为 m、n，0 ≤ m, n ≤ 5000）。要求原地复用原有结点，不得申请新结点、不得修改 data，将两表合并为一个递增有序（非递减）的无头结点单链表并返回新表头指针。输入 m n 及两表各结点值，驱动程序输出合并后的序列，空链输出 EMPTY。请写出设计思想、函数实现与时空复杂度。",
  question: "将两递减链合并为递增链时，每次应取出两链当前表头中哪一个结点执行头插？",
  right: "值较大的结点",
  wrong: "值较小的结点",
  anchor: "pick->next = res",
  why: "两输入链表均为递减有序，表头元素分别是各自剩余部分的最大值。每次选取两表头中较大者，以头插法接入结果链 res，先插入的较大元素自然沉到尾部，后插入的较小元素留在头部，一趟归并即得递增有序链。",
  task: "尝试一条为空、两条皆空、区间无交集以及含大量重复负值的输入，检查单链断边与头插顺序。",
  cost: "每个结点仅摘取并头插一次，时间复杂度 O(m + n)，辅助空间复杂度 O(1)。",
  pre: listHeader,
  stub: "Node *mergeDescToAsc(Node *a, Node *b)",
  solution: String.raw`Node *mergeDescToAsc(Node *a, Node *b) {
    Node *res = NULL;
    while (a || b) {
        Node *pick;
        if (!b || (a && a->data >= b->data)) {
            pick = a;
            a = a->next;
        } else {
            pick = b;
            b = b->next;
        }
        pick->next = res;
        res = pick;
    }
    return res;
}`,
  driver: String.raw`
int main(void) {
    int m, n;
    if (scanf("%d%d", &m, &n) != 2 || m < 0 || n < 0 || m > 5000 || n > 5000) return 1;
    static Node la[5000], lb[5000];
    for (int i = 0; i < m; i++) {
        if (scanf("%d", &la[i].data) != 1) return 1;
        la[i].next = (i + 1 < m) ? &la[i + 1] : NULL;
    }
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &lb[i].data) != 1) return 1;
        lb[i].next = (i + 1 < n) ? &lb[i + 1] : NULL;
    }
    Node *p = mergeDescToAsc(m ? la : NULL, n ? lb : NULL);
    int total = m + n;
    if (total == 0) {
        if (p != NULL) return 2;
        puts("EMPTY");
        return 0;
    }
    for (int i = 0; i < total; i++) {
        if (!p) return 2;
        if (i) putchar(' ');
        printf("%d", p->data);
        p = p->next;
    }
    putchar('\n');
    return p != NULL ? 3 : 0;
}`,
  cases: [
    ["3 3\n9 5 2\n8 5 1", "1 2 5 5 8 9"],
    ["3 2\n10 8 6\n3 1", "1 3 6 8 10"],
    ["0 4\n7 4 4 -2", "-2 4 4 7"],
    ["3 0\n5 0 -5", "-5 0 5"],
    ["0 0", "EMPTY"],
    ["3 2\n-1 -1 -1\n-1 -9", "-9 -1 -1 -1 -1"],
  ],
};

const algo20: Lab = {
  id: "algo-20",
  title: "检测单链表环入口结点下标",
  word: "while",
  prompt:
    "给定无头结点单链表 head（结点编号 0 至 n-1，0 ≤ n ≤ 10000，可能为空），其尾结点的 next 可能指向表内某结点从而成环，也可能指向 NULL。要求使用 Floyd 快慢指针法，在不修改链表结构且不使用哈希表的前提下检测是否存在环：若有环返回环入口结点的 0-based 下标，无环返回 -1。输入 n pos（pos=-1 表示无环，否则尾结点指向下标 pos）及 n 个结点值，驱动程序输出 detectCycleIndex(head)。请写出设计思想、函数实现与时空复杂度。",
  question: "快慢指针首次在环内相遇后，将一指针重置回 head，两指针以什么步长继续移动必在环入口相遇？",
  right: "均每次走 1 步",
  wrong: "快指针仍每次走 2 步",
  anchor: "if (slow == fast)",
  why: "设表头到环入口距离为 a，环长为 L。快指针步长为 2、慢指针步长为 1，相遇时慢指针走过 a+b 步且满足 a+b 是 L 的整数倍。此时将 p 放回 head，p 与 slow 每次同走 1 步，经过恰好 a 步后两者首次在环入口相遇，累计步数 idx 即为环入口的 0-based 下标。",
  task: "分别测试无环、头结点即环入口（pos=0）、尾结点自环（pos=n-1）、单结点自环及空链，注意全相等 data 不能用来判环。",
  cost: "判环与定位入口均为线性步数，时间复杂度 O(n)，辅助空间复杂度 O(1)。",
  pre: listHeader,
  stub: "int detectCycleIndex(Node *head)",
  solution: String.raw`int detectCycleIndex(Node *head) {
    Node *slow = head, *fast = head;
    while (fast && fast->next) {
        slow = slow->next;
        fast = fast->next->next;
        if (slow == fast) {
            Node *p = head;
            int idx = 0;
            while (p != slow) {
                p = p->next;
                slow = slow->next;
                idx++;
            }
            return idx;
        }
    }
    return -1;
}`,
  driver: String.raw`
int main(void) {
    int n, pos;
    if (scanf("%d%d", &n, &pos) != 2 || n < 0 || n > 10000 || pos < -1 || pos >= n) return 1;
    static Node a[10000];
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i].data) != 1) return 1;
        a[i].next = (i + 1 < n) ? &a[i + 1] : NULL;
    }
    if (n > 0 && pos >= 0) a[n - 1].next = &a[pos];
    printf("%d\n", detectCycleIndex(n ? a : NULL));
    return 0;
}`,
  cases: [
    ["5 2\n10 20 30 40 50", "2"],
    ["4 -1\n1 2 3 4", "-1"],
    ["4 0\n5 5 5 5", "0"],
    ["3 2\n7 8 9", "2"],
    ["1 0\n99", "0"],
    ["0 -1", "-1"],
  ],
};

const algo21: Lab = {
  id: "algo-21",
  title: "单链表局部区间 [m, n] 原地逆置",
  word: "for",
  prompt:
    "给定无头结点单链表 head（长度为 len，1 ≤ len ≤ 10000）及 1-based 区间 [m, n]（1 ≤ m ≤ n ≤ len）。要求仅通过一次遍历，原地将第 m 个至第 n 个结点之间的子链表逆置，其余结点相对位置不变，不得申请新结点、不得修改 data，返回逆置后的链表头指针。输入 len m n 及 len 个整数，驱动程序输出逆置后的完整序列。请写出设计思想、函数实现与时空复杂度。",
  question: "使用局部虚拟头结点 dummy（dummy.next = head）主要解决哪类边界问题？",
  right: "统一处理 m = 1 时表头发生变更的情况",
  wrong: "减少一次链表遍历",
  anchor: "nxt->next = pre->next",
  why: "在栈上构造临时虚拟头结点 dummy 指向 head，使第 m 个结点恒有直接前驱 pre。固定区间首结点 cur = pre->next，重复 n-m 次将 cur 的后继 nxt 摘下并头插到 pre 之后，单趟完成局部逆置并统一处理 m = 1。",
  task: "测试 m=1 部分逆置、整链逆置、逆置尾部区间以及 m=n 的单结点区间，画出头插三步指针改写顺序。",
  cost: "只遍历到第 n 个结点，时间复杂度 O(n)（至多 O(len)），辅助空间复杂度 O(1)。",
  pre: listHeader,
  stub: "Node *reverseBetween(Node *head, int m, int n)",
  solution: String.raw`Node *reverseBetween(Node *head, int m, int n) {
    if (!head || m >= n) return head;
    Node dummy;
    dummy.data = 0;
    dummy.next = head;
    Node *pre = &dummy;
    for (int i = 1; i < m; i++) pre = pre->next;
    Node *cur = pre->next;
    for (int i = 0; i < n - m; i++) {
        Node *nxt = cur->next;
        cur->next = nxt->next;
        nxt->next = pre->next;
        pre->next = nxt;
    }
    return dummy.next;
}`,
  driver: String.raw`
int main(void) {
    int len, m, n;
    if (scanf("%d%d%d", &len, &m, &n) != 3 || len < 1 || len > 10000 || m < 1 || m > n || n > len) return 1;
    static Node a[10000];
    for (int i = 0; i < len; i++) {
        if (scanf("%d", &a[i].data) != 1) return 1;
        a[i].next = (i + 1 < len) ? &a[i + 1] : NULL;
    }
    Node *p = reverseBetween(a, m, n);
    for (int i = 0; i < len; i++) {
        if (!p) return 2;
        if (i) putchar(' ');
        printf("%d", p->data);
        p = p->next;
    }
    putchar('\n');
    return p != NULL ? 3 : 0;
}`,
  cases: [
    ["5 2 4\n1 2 3 4 5", "1 4 3 2 5"],
    ["5 1 3\n10 20 30 40 50", "30 20 10 40 50"],
    ["4 1 4\n1 2 3 4", "4 3 2 1"],
    ["5 3 5\n1 2 3 4 5", "1 2 5 4 3"],
    ["4 2 2\n9 -1 4 7", "9 -1 4 7"],
    ["1 1 1\n42", "42"],
  ],
};

const algo22: Lab = {
  id: "algo-22",
  title: "多类型括号匹配与首个非法位置",
  word: "for",
  prompt:
    "给定不含空白字符的表达式字符串 s（长度 1 ≤ len ≤ 10000），其中可能包含三种括号 ()、[]、{} 以及其他普通字符。使用顺序栈检验括号匹配：扫描中若遇到栈空或与栈顶不匹配的右括号，立即返回该右括号的 1-based 位置；若扫描结束后栈非空，返回栈中尚未匹配的最靠前（即栈底）左括号的 1-based 位置；若全部合法匹配，返回 0。输入一行字符串 s，驱动程序输出 checkBrackets(s)。请写出设计思想、函数实现与时空复杂度。",
  question: "对字符串 x+({[a] 进行括号检查，扫描结束后返回哪个 1-based 位置？",
  right: "3",
  wrong: "4",
  anchor: "ans = pos[0]",
  why: "顺序栈同时记录未匹配左括号的类型及其 1-based 下标。遇左括号入栈；遇右括号检查栈非空且类型匹配后弹栈，否则当场报错返回当前位置。扫描完毕若栈仍非空，栈底 pos[0] 保存的正是全局最早出现的未闭合左括号位置。",
  task: "分别测试类型错配、开头即右括号、末尾多右括号、残留多个左括号以及完全不含括号的字符串。",
  cost: "每个字符最多入栈出栈各一次，时间复杂度 O(n)，顺序栈辅助空间复杂度 O(n)。",
  pre: "#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n",
  stub: "int checkBrackets(const char *s)",
  solution: String.raw`int checkBrackets(const char *s) {
    int n = (int)strlen(s);
    char *ch = (char *)malloc((size_t)(n + 1));
    int *pos = (int *)malloc(sizeof(int) * (size_t)(n + 1));
    if (!ch || !pos) exit(1);
    int top = 0, ans = 0;
    for (int i = 0; i < n; i++) {
        char c = s[i];
        if (c == '(' || c == '[' || c == '{') {
            ch[top] = c;
            pos[top] = i + 1;
            top++;
        } else if (c == ')' || c == ']' || c == '}') {
            if (top == 0 ||
                (c == ')' && ch[top - 1] != '(') ||
                (c == ']' && ch[top - 1] != '[') ||
                (c == '}' && ch[top - 1] != '{')) {
                ans = i + 1;
                break;
            }
            top--;
        }
    }
    if (ans == 0 && top > 0) ans = pos[0];
    free(ch);
    free(pos);
    return ans;
}`,
  driver: String.raw`
int main(void) {
    static char s[10005];
    if (scanf("%10000s", s) != 1) return 1;
    printf("%d\n", checkBrackets(s));
    return 0;
}`,
  cases: [
    ["a+(b*[c-{d/2}])", "0"],
    ["{[a+b)]}", "6"],
    [")(a+b)", "1"],
    ["([{}]))", "7"],
    ["x+({[a]", "3"],
    ["408+2026", "0"],
  ],
};

const algo23: Lab = {
  id: "algo-23",
  title: "后缀表达式（逆波兰式）栈求值",
  word: "while",
  prompt:
    "给定以空格分隔的合法后缀表达式字符串 expr（长度不超过 100000），每个记号要么是有符号十进制整数（支持多位数及负数，如 -12），要么是二元四则运算符 +、-、*、/。整数除法按 C 语言向零截断，保证不出现除 0，且全部中间与最终结果在 64 位有符号整数 long long 范围内。请使用顺序栈实现 evalRPN(expr) 返回计算结果。输入一行后缀表达式，驱动程序输出求值结果。请写出设计思想、函数实现与时空复杂度。",
  question: "计算后缀表达式 10 3 - 时，先出栈的 3 应作为减法的哪一侧操作数？",
  right: "右操作数（10 - 3 = 7）",
  wrong: "左操作数（3 - 10 = -7）",
  anchor: "long long b = st[--top]",
  why: "自左向右切分记号：若记号为单个运算符（注意区分单独的 '-' 与负数如 '-12'），则先弹出右操作数 b、再弹出左操作数 a，计算 a op b 后压回栈；否则解析完整十进制数入栈。扫描结束时栈顶即为表达式的值。",
  task: "测试多位数与负数的区分、向零截断的负数除法、减法/除法顺序及超过 32 位 int 范围的中间乘积。",
  cost: "每个字符仅扫描一次，每个操作数与运算结果各入栈出栈一次，时间复杂度 O(L)，辅助空间复杂度 O(L)（L 为串长）。",
  pre: "#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n",
  stub: "long long evalRPN(const char *expr)",
  solution: String.raw`long long evalRPN(const char *expr) {
    int n = (int)strlen(expr);
    long long *st = (long long *)malloc(sizeof(long long) * (size_t)(n + 2));
    if (!st) exit(1);
    int top = 0;
    for (int i = 0; i < n; ) {
        while (i < n && (expr[i] == ' ' || expr[i] == '\t' || expr[i] == '\r' || expr[i] == '\n')) i++;
        if (i >= n) break;
        int isOp = (expr[i] == '+' || expr[i] == '-' || expr[i] == '*' || expr[i] == '/') &&
                   (i + 1 == n || expr[i + 1] == ' ' || expr[i + 1] == '\t' || expr[i + 1] == '\r' || expr[i + 1] == '\n');
        if (isOp) {
            long long b = st[--top];
            long long a = st[--top];
            if (expr[i] == '+') st[top++] = a + b;
            else if (expr[i] == '-') st[top++] = a - b;
            else if (expr[i] == '*') st[top++] = a * b;
            else st[top++] = a / b;
            i++;
        } else {
            long long sign = 1, val = 0;
            if (expr[i] == '-') { sign = -1; i++; }
            else if (expr[i] == '+') { i++; }
            while (i < n && expr[i] >= '0' && expr[i] <= '9') {
                val = val * 10 + (expr[i] - '0');
                i++;
            }
            st[top++] = sign * val;
        }
    }
    long long ans = top > 0 ? st[0] : 0;
    free(st);
    return ans;
}`,
  driver: String.raw`
int main(void) {
    static char buf[100005];
    if (!fgets(buf, sizeof(buf), stdin)) return 1;
    printf("%lld\n", evalRPN(buf));
    return 0;
}`,
  cases: [
    ["12 3 4 + * 6 - 2 /", "39"],
    ["15 7 1 1 + - / 3 * 2 1 1 + + -", "5"],
    ["-7 2 / -3 * 5 -", "4"],
    ["4082026", "4082026"],
    ["100000 100000 * 5000000000 -", "5000000000"],
    ["1 2 3 4 5 + + + +", "15"],
  ],
};

const algo24: Lab = {
  id: "algo-24",
  title: "限定栈容量 C 下的出栈序列验证",
  word: "while",
  prompt:
    "元素 1, 2, …, n 按递增顺序依次入栈（1 ≤ n ≤ 10000），栈的最大容量为 C（1 ≤ C ≤ n），入栈与出栈可交错进行。给定长度为 n 的目标序列 out[]，判断它是否能作为合法出栈序列产生：合法返回 1，否则返回 0。输入 n C 及 n 个整数，驱动程序合法输出 YES，非法输出 NO。请写出设计思想、函数实现与时空复杂度。",
  question: "当 n = 5、栈容量 C = 2 时，序列 2 4 3 1 5 是否合法？",
  right: "不合法（出 2 后 1 仍在栈底，再压 3 即满无法压 4）",
  wrong: "合法（因为不含 312 模式）",
  anchor: "nextIn > n || top == cap",
  why: "用大小为 C 的顺序栈直接模拟入栈与出栈：对每个期望输出 want，只要栈空或栈顶不等于 want 就继续压入下一个元素 nextIn；若压栈前发现栈已满（top == cap）或已无可压元素（nextIn > n），则该序列必不合法。",
  task: "对比容量 C=2 时 2 3 1 5 4 与 2 4 3 1 5，再测试 C=1 与 C=n 的极端容量。",
  cost: "1..n 每个元素至多入栈、出栈各一次，时间复杂度 O(n)；模拟栈长度上限为 C，辅助空间复杂度 O(C)。",
  pre: "#include <stdio.h>\n#include <stdlib.h>\n",
  stub: "int isValidPopSeq(const int out[], int n, int cap)",
  solution: String.raw`int isValidPopSeq(const int out[], int n, int cap) {
    if (cap <= 0 || n <= 0) return 0;
    int *st = (int *)malloc(sizeof(int) * (size_t)cap);
    if (!st) exit(1);
    int top = 0, nextIn = 1, ok = 1;
    for (int i = 0; i < n; i++) {
        int want = out[i];
        while (top == 0 || st[top - 1] != want) {
            if (nextIn > n || top == cap) {
                ok = 0;
                break;
            }
            st[top++] = nextIn++;
        }
        if (!ok) break;
        top--;
    }
    free(st);
    return ok;
}`,
  driver: String.raw`
int main(void) {
    int n, cap;
    static int out[10000];
    if (scanf("%d%d", &n, &cap) != 2 || n < 1 || n > 10000 || cap < 1 || cap > n) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &out[i]) != 1) return 1;
    }
    puts(isValidPopSeq(out, n, cap) ? "YES" : "NO");
    return 0;
}`,
  cases: [
    ["5 2\n2 3 1 5 4", "YES"],
    ["5 2\n2 4 3 1 5", "NO"],
    ["4 4\n2 4 1 3", "NO"],
    ["4 4\n4 3 2 1", "YES"],
    ["4 1\n1 2 3 4", "YES"],
    ["3 1\n2 1 3", "NO"],
  ],
};

const algo25: Lab = {
  id: "algo-25",
  title: "滑动窗口最大值（单调双端队列）",
  word: "while",
  prompt:
    "给定长度为 n 的整数数组 a[] 和窗口大小 k（1 ≤ k ≤ n ≤ 100000），窗口每次向右滑动 1 格，共形成 n - k + 1 个连续窗口。请使用单调递减双端队列在 O(n) 时间内求出每个窗口的最大值，依次存入 ans[0..n-k]。不得修改数组 a。输入 n k 及 n 个 32 位有符号整数，驱动程序依次输出全部窗口最大值。请写出设计思想、函数实现与时空复杂度。",
  question: "单调双端队列中为什么必须存元素下标而不是直接存元素值？",
  right: "需要用下标判断队首最大值是否已滑出当前窗口",
  wrong: "为了节省一半内存空间",
  anchor: "dq[head] <= i - k",
  why: "维护一个队首到队尾对应值单调递减的双端队列（存下标）。每步先淘汰队首已滑出窗口（下标 ≤ i - k）的元素，再从队尾弹出所有不大于 a[i] 的较旧元素（它们永无机会再成为最大值），入队 i 后队首即当前窗口最大值。",
  task: "测试严格递减（检验队首每步过期）、k=1、k=n、全相等负数及 32 位极值输入。",
  cost: "每个下标入队一次、至多从队首或队尾出队一次，时间复杂度 O(n)，辅助空间复杂度 O(n)。",
  pre: "#include <stdio.h>\n#include <stdlib.h>\n",
  stub: "void slidingWindowMax(const int a[], int n, int k, int ans[])",
  solution: String.raw`void slidingWindowMax(const int a[], int n, int k, int ans[]) {
    int *dq = (int *)malloc(sizeof(int) * (size_t)n);
    if (!dq) exit(1);
    int head = 0, tail = 0;
    for (int i = 0; i < n; i++) {
        if (head < tail && dq[head] <= i - k) head++;
        while (head < tail && a[dq[tail - 1]] <= a[i]) tail--;
        dq[tail++] = i;
        if (i >= k - 1) ans[i - k + 1] = a[dq[head]];
    }
    free(dq);
}`,
  driver: String.raw`
int main(void) {
    int n, k;
    static int a[100000], ans[100000];
    if (scanf("%d%d", &n, &k) != 2 || n < 1 || n > 100000 || k < 1 || k > n) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1) return 1;
    }
    slidingWindowMax(a, n, k, ans);
    int cnt = n - k + 1;
    for (int i = 0; i < cnt; i++) {
        if (i) putchar(' ');
        printf("%d", ans[i]);
    }
    putchar('\n');
    return 0;
}`,
  cases: [
    ["8 3\n1 3 -1 -3 5 3 6 7", "3 3 5 5 6 7"],
    ["4 1\n4 -2 9 0", "4 -2 9 0"],
    ["5 5\n-8 -3 -10 -1 -5", "-1"],
    ["5 3\n9 7 5 3 1", "9 7 5"],
    ["6 2\n-4 -4 -4 -4 -4 -4", "-4 -4 -4 -4 -4"],
    ["4 2\n-2147483648 0 100 2147483647", "0 100 2147483647"],
  ],
};

const algo26: Lab = {
  id: "algo-26",
  title: "柱状图中最大矩形面积（单调栈）",
  word: "while",
  prompt:
    "给定 n 根相邻柱子的非负整数高度 h[0..n-1]（1 ≤ n ≤ 100000，0 ≤ h[i] ≤ 10^9），每根柱子宽度均为 1。请使用单调递增栈在 O(n) 时间内求柱状图中能勾勒出的最大矩形面积，以 long long 返回（注意防 32 位溢出）。输入 n 及 n 个非负整数，驱动程序输出最大面积。请写出设计思想、函数实现与时空复杂度。",
  question: "对严格递增柱高 1, 2, 3, 4, 5，末尾为什么要追加一个高度为 0 的哨兵柱？",
  right: "迫使栈中剩余所有柱子出栈并结算面积",
  wrong: "防止数组下标为负数",
  anchor: "h[st[top - 1]] > cur",
  why: "维护柱高单调非降的下标栈。当遇到更矮的柱子 cur（或在末尾 i = n 处引入虚拟哨兵 0）时，栈顶柱子右侧首个更矮边界即 i，弹出后新栈顶（栈空则视为 -1）为左侧首个更矮边界，最大扩展宽度为 i - left - 1，从而一次扫描结算每根柱子主导的最大矩形。",
  task: "尝试含 0 高度柱隔断、严格递增序列、全 0、单柱及高 10^9 的多柱输入，检验哨兵结算与 64 位乘法。",
  cost: "每个柱子下标入栈、出栈各一次，时间复杂度 O(n)，辅助空间复杂度 O(n)。",
  pre: "#include <stdio.h>\n#include <stdlib.h>\n",
  stub: "long long largestRectangleArea(const int h[], int n)",
  solution: String.raw`long long largestRectangleArea(const int h[], int n) {
    int *st = (int *)malloc(sizeof(int) * (size_t)(n + 1));
    if (!st) exit(1);
    int top = 0;
    long long best = 0;
    for (int i = 0; i <= n; i++) {
        int cur = (i == n) ? 0 : h[i];
        while (top > 0 && h[st[top - 1]] > cur) {
            long long height = h[st[--top]];
            int left = (top == 0) ? -1 : st[top - 1];
            long long width = (long long)(i - left - 1);
            long long area = height * width;
            if (area > best) best = area;
        }
        st[top++] = i;
    }
    free(st);
    return best;
}`,
  driver: String.raw`
int main(void) {
    int n;
    static int h[100000];
    if (scanf("%d", &n) != 1 || n < 1 || n > 100000) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &h[i]) != 1 || h[i] < 0) return 1;
    }
    printf("%lld\n", largestRectangleArea(h, n));
    return 0;
}`,
  cases: [
    ["6\n2 1 5 6 2 3", "10"],
    ["6\n4 4 0 3 5 3", "9"],
    ["5\n1 2 3 4 5", "9"],
    ["4\n0 0 0 0", "0"],
    ["1\n17", "17"],
    ["5\n1000000000 1000000000 1000000000 1000000000 1000000000", "5000000000"],
  ],
};

const algo27: Lab = {
  id: "algo-27",
  title: "KMP 统计重叠出现次数与首次位置",
  word: "while",
  prompt:
    "给定非空主串 text 与非空模式串 pat（均不含空白字符，长度 1 ≤ len ≤ 100000）。请使用 KMP 算法在 O(|text| + |pat|) 时间内统计 pat 在 text 中的全部出现次数（允许重叠匹配），并记录首次匹配的 1-based 起始位置（若未出现则记为 0），分别写入 *count 与 *firstPos。输入两行分别为 text 和 pat，驱动程序输出 count 和 firstPos。请写出设计思想、函数实现与时空复杂度。",
  question: "主串 ababa 与模式串 aba 完全匹配一次后，模式串指针 j 应回退到哪里以支持重叠匹配？",
  right: "pi[m - 1]（值为 1，保留已匹配的后缀 a）",
  wrong: "0（从模式串开头重新匹配）",
  anchor: "j = pi[j - 1]",
  why: "先构造模式串的前缀函数 pi[]（pi[k] 表示 pat[0..k] 的最长相等真前后缀长度）。匹配阶段主串指针 i 永不回退；每当 j 达到 m 完成一次匹配时，记录计数与首次 1-based 位置 i - m + 2，并令 j = pi[j - 1] 继续扫描，既不漏重叠匹配又保持严格线性时间。",
  task: "测试全同字符最大重叠（aaaaa 找 aa）、强前缀失配回退（abababc 找 ababc）、模式串长于主串及末位单字符命中。",
  cost: "构造 pi 用时 O(m)，匹配扫描主串用时 O(n)，总时间复杂度 O(n + m)，辅助空间复杂度 O(m)。",
  pre: "#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n",
  stub: "void kmpCount(const char *text, const char *pat, int *count, int *firstPos)",
  solution: String.raw`void kmpCount(const char *text, const char *pat, int *count, int *firstPos) {
    int n = (int)strlen(text), m = (int)strlen(pat);
    *count = 0;
    *firstPos = 0;
    if (m <= 0 || m > n) return;
    int *pi = (int *)malloc(sizeof(int) * (size_t)m);
    if (!pi) exit(1);
    pi[0] = 0;
    for (int i = 1, j = 0; i < m; i++) {
        while (j > 0 && pat[i] != pat[j]) j = pi[j - 1];
        if (pat[i] == pat[j]) j++;
        pi[i] = j;
    }
    for (int i = 0, j = 0; i < n; i++) {
        while (j > 0 && text[i] != pat[j]) j = pi[j - 1];
        if (text[i] == pat[j]) j++;
        if (j == m) {
            (*count)++;
            if (*firstPos == 0) *firstPos = i - m + 2;
            j = pi[j - 1];
        }
    }
    free(pi);
}`,
  driver: String.raw`
int main(void) {
    static char text[100005], pat[100005];
    if (scanf("%100000s%100000s", text, pat) != 2) return 1;
    int count = 0, firstPos = 0;
    kmpCount(text, pat, &count, &firstPos);
    printf("%d %d\n", count, firstPos);
    return 0;
}`,
  cases: [
    ["ababa\naba", "2 1"],
    ["aaaaa\naa", "4 1"],
    ["abababc\nababc", "1 3"],
    ["ababababa\nababc", "0 0"],
    ["abc\nabcd", "0 0"],
    ["xyz9k\nk", "1 5"],
  ],
};

const algo28: Lab = {
  id: "algo-28",
  title: "利用 KMP next 数组求最短循环节",
  word: "while",
  prompt:
    "给定非空模式串 s（长度 1 ≤ n ≤ 100000，不含空白字符），求其最短循环节（最小周期）长度 p：即满足对所有 p ≤ i < n 均有 s[i] == s[i - p] 的最小正整数 p（允许末尾循环节不完整，即 s 可看作长为 p 的子串无限重复后的前缀）。请构造 KMP 的 next 数组（next[k] 为前缀 s[0..k-1] 的最长相等真前后缀长度），在 O(n) 时间内计算 n - next[n] 并返回。输入一行字符串 s，驱动程序输出 shortestPeriod(s)。请写出设计思想、函数实现与时空复杂度。",
  question: "对于模式串 abcab（n = 5），其最长相等真前后缀长度 next[5] 与最短循环节长度分别是多少？",
  right: "next[5] = 2，最短循环节为 5 - 2 = 3",
  wrong: "next[5] = 2，最短循环节为 5",
  anchor: "int ans = n - next[n]",
  why: "若 s 存在周期 p，等价于 s[0..n-p-1] 与 s[p..n-1] 相等，即存在长度为 n - p 的相等真前后缀。因此最小周期 p 必然对应最长相等真前后缀 next[n]，直接有 p = n - next[n]（若额外要求整除才算严格整周期，则需再判 n % p == 0）。",
  task: "分别测试整周期串 ababab、非整除前缀周期串 abcab、多级回退串 abaababaab、全同串及无重复串。",
  cost: "构造长度为 n+1 的 next 数组时 j 增减总次数不超过 2n，时间复杂度 O(n)，辅助空间复杂度 O(n)。",
  pre: "#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n",
  stub: "int shortestPeriod(const char *s)",
  solution: String.raw`int shortestPeriod(const char *s) {
    int n = (int)strlen(s);
    if (n <= 0) return 0;
    int *next = (int *)malloc(sizeof(int) * (size_t)(n + 1));
    if (!next) exit(1);
    next[0] = -1;
    int i = 0, j = -1;
    while (i < n) {
        if (j == -1 || s[i] == s[j]) {
            next[++i] = ++j;
        } else {
            j = next[j];
        }
    }
    int ans = n - next[n];
    free(next);
    return ans;
}`,
  driver: String.raw`
int main(void) {
    static char s[100005];
    if (scanf("%100000s", s) != 1) return 1;
    printf("%d\n", shortestPeriod(s));
    return 0;
}`,
  cases: [
    ["ababab", "2"],
    ["abcab", "3"],
    ["abaababaab", "5"],
    ["aaaaa", "1"],
    ["abcdef", "6"],
    ["z", "1"],
  ],
};

export const ALGO_BATCH_2: Lab[] = [
  algo15,
  algo16,
  algo17,
  algo18,
  algo19,
  algo20,
  algo21,
  algo22,
  algo23,
  algo24,
  algo25,
  algo26,
  algo27,
  algo28,
];
