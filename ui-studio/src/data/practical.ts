// Each test uses the course's own driver. Only the answer function is editable in an exam.
export interface Lab {
  id: string;
  title: string;
  prompt: string;
  question: string;
  right: string;
  wrong: string;
  anchor: string;
  why: string;
  task: string;
  word: string;
  pre: string;
  stub: string;
  solution: string;
  driver: string;
  cases: [string, string][];
  cost: string;
}
const tree =
  "#include <stdio.h>\n#include <limits.h>\ntypedef struct Node { int data; struct Node *left, *right; } Node, *BTree;\n";
const build = String.raw`
int main(void) {
    int n, k;
    if (scanf("%d%d", &n, &k)!=2 || n<1 || n>1000) return 1;
    Node nodes[1000] = {};
    BTree root = NULL;
    for (int i=0; i<n; ++i) {
        if (scanf("%d", &nodes[i].data)!=1) return 1;
        BTree *p=&root;
        while (*p) {
            if (nodes[i].data == (*p)->data) return 1;
            p=nodes[i].data < (*p)->data ? &(*p)->left : &(*p)->right;
        }
        *p=&nodes[i];
    }
    searchX(root,k);
    return 0;
}`;
export const nearest: Lab = {
  id: "2026-41-nearest",
  title: "BST 最近键与并列输出",
  word: "while",
  prompt:
    "给定非空严格二叉搜索树和整数 k，输出与 k 绝对差最小的所有键。每行先写差值再写键，按键递增。教学输入为 n、k 和 n 个互异的 32 位整数，按输入顺序建树。只分析查找部分。",
  question: "键为 2、5、9，目标是 7。最近的键有几个？",
  right: "两个",
  wrong: "一个",
  anchor: "lo = root",
  why: "沿查找路径保留最靠近目标的左右邻居。舍弃的子树不会给出更近的键。相同差值时两边都要输出，做减法前先提升到 long long。",
  task: "把目标换成 9、−1、7，分别检验精确命中、单侧候选和并列。",
  cost: "时间 O(h)，辅助空间 O(1)。树退化时 h 可等于 n。",
  pre: tree,
  stub: "void searchX(BTree root, int k)",
  driver: build.replace(" = {};", " = {0};"),
  solution: String.raw`void searchX(BTree root, int k) {
    BTree lo = NULL, hi = NULL;
    while (root) {
        if (root->data == k) { printf("0 %d\n", k); return; }
        if (root->data < k) {
            lo = root;  // 本结点左边不可能更近
            root = root->right;
        } else {
            hi = root;
            root = root->left;
        }
    }
    long long a = lo ? (long long)k - lo->data : LLONG_MAX;
    long long b = hi ? (long long)hi->data - k : LLONG_MAX;
    if (lo && a <= b) printf("%lld %d\n", a, lo->data);
    if (hi && b <= a) printf("%lld %d\n", b, hi->data);
}`,
  cases: [
    ["3 7\n5 2 9", "2 5\n2 9"],
    ["3 5\n5 2 9", "0 5"],
    ["1 -2147483648\n2147483647", "4294967295 2147483647"],
    ["4 20\n5 7 8 10", "10 10"],
  ],
};
const range: Lab = {
  id: "x-range",
  title: "BST 闭区间的两个边界",
  word: "while",
  prompt:
    "给定一棵非空严格二叉搜索树与 L ≤ R。输出闭区间 [L,R] 内的最小键、最大键，用空格分隔；只有一个键也输出两次，没有输出 EMPTY。不得修改树。输入 n L R，随后是 n 个互异键，按序插入建树。1 ≤ n ≤ 1000，键与边界均为 32 位有符号整数。请写出设计思想，尽可能高效地实现 solve 并分析时空复杂度。",
  question: "键为 3、8、10，区间 [4,9] 应输出什么？",
  right: "8 8",
  wrong: "3 10",
  anchor: "p->data >= L",
  why: "先沿树寻找不小于 L 的最小键，再独立寻找不大于 R 的最大键。候选缺失或交叉说明区间为空，不能只查与端点最近的键。",
  task: "分别构造边界正好命中、区间位于两键之间和全部键都入选的输入。",
  cost: "两次各走一条根到叶的路径，时间 O(h)，辅助空间 O(1)。",
  pre: tree,
  stub: "void solve(BTree root, int L, int R)",
  driver: build
    .replace("n, k", "n, L, R")
    .replace('"%d%d", &n, &k)!=2', '"%d%d%d", &n, &L, &R)!=3')
    .replace("searchX(root,k)", "solve(root,L,R)")
    .replace(" = {};", " = {0};"),
  solution: String.raw`void solve(BTree root, int L, int R) {
    BTree a=NULL, b=NULL, p=root;
    while (p) {
        if (p->data >= L) { a=p; p=p->left; }
        else p=p->right;
    }
    p=root;
    while (p) {
        if (p->data <= R) { b=p; p=p->right; }
        else p=p->left;
    }
    if (!a || !b || a->data > b->data) puts("EMPTY");
    else printf("%d %d\n", a->data, b->data);
}`,
  cases: [
    ["7 5 14\n9 4 15 2 6 13 18", "6 13"],
    ["5 4 9\n6 4 9 1 10", "4 9"],
    ["3 6 7\n8 5 10", "EMPTY"],
    ["1 -2 -2\n-2", "-2 -2"],
    ["2 7 9\n1 3", "EMPTY"],
    ["4 -9 20\n-4 -1 2 8", "-4 8"],
  ],
};

const list: Lab = {
  id: "x-list",
  title: "单链表稳定分流",
  word: "struct",
  prompt:
    "无头结点单链表可能为空。把值小于 k 的结点放在前面，其余放后面，每组内部保持原相对次序。复用原结点，不改 data，不申请新结点，返回新的首指针。输入 n k 与 n 个整数（0 ≤ n ≤ 1000）。驱动程序输出遍历结果，空链输出 EMPTY。写出设计思想、函数和复杂度。",
  question: "3→1→4→2 按小于 3 分组，前两个值是什么？",
  right: "1 2",
  wrong: "2 1",
  anchor: "Node *next",
  why: "保存后继，断开旧边，用两条链分别尾插，最后接起来。头插会颠倒组内顺序。用指向尾部空指针的指针，可同时处理空链和首结点。",
  task: "试试空链、全部小于 k、交替分布。画出最后一条 next 边。",
  cost: "每个结点移动一次，时间 O(n)，辅助空间 O(1)。",
  pre: "#include <stdio.h>\ntypedef struct Node { int data; struct Node *next; } Node;\n",
  stub: "Node *solve(Node *head, int k)",
  solution: `Node *solve(Node *head, int k) {
    Node *a=NULL, *b=NULL;
    Node **ta=&a, **tb=&b;
    while (head) {
        Node *next=head->next;
        head->next=NULL;
        if (head->data < k) { *ta=head; ta=&head->next; }
        else { *tb=head; tb=&head->next; }
        head=next;
    }
    *ta=b;
    return a;
}`,
  driver: String.raw`
int main(void) {
    int n,k;
    if (scanf("%d%d",&n,&k)!=2 || n<0 || n>1000) return 1;
    Node a[1000];
    for(int i=0;i<n;i++){
        if(scanf("%d",&a[i].data)!=1) return 1;
        a[i].next=i+1<n?&a[i+1]:NULL;
    }
    Node *p=solve(n?a:NULL,k);
    if(!n && !p) puts("EMPTY");
    for(int i=0;i<n;i++){
        if(!p) return 2;
        printf("%d ",p->data); p=p->next;
    }
    return p!=NULL;
}`,
  cases: [
    ["5 3\n3 1 4 2 3", "1 2 3 4 3"],
    ["0 0", "EMPTY"],
    ["4 1\n2 1 4 6", "2 1 4 6"],
    ["3 12\n2 9 1", "2 9 1"],
    ["6 0\n0 -3 1 -2 -1 4", "-3 -2 -1 0 1 4"],
    ["1 5\n5", "5"],
  ],
};
const mono: Lab = {
  id: "x-stack",
  title: "右侧第一个严格更小值",
  word: "while",
  prompt:
    "对数组每个位置 i，求其右侧第一个严格小于 a[i] 的元素与它的下标差；不存在则填 0。不得修改输入，结果写入 ans。输入 n 和 n 个整数（1 ≤ n ≤ 10000），驱动程序按序输出所有差值。设计优于逐项向右扫描的算法，写出思路、函数和复杂度。",
  question: "序列 5、5、3 中，第一个 5 要向右走几步？",
  right: "2",
  wrong: "1",
  anchor: "a[st[top-1]] > a[i]",
  why: "栈中存还没找到答案的下标，栈底到栈顶对应值不降。更小值出现时，弹出所有严格更大的元素并记录距离；相等不能弹。",
  task: "试试全相等、严格递增、最后突然变小的输入。",
  cost: "每个下标入栈一次、最多出栈一次。时间 O(n)，辅助空间按 n 分配为 O(n)。",
  pre: "#include <stdio.h>\n#include <stdlib.h>\n",
  stub: "void solve(const int a[], int n, int ans[])",
  solution: `void solve(const int a[], int n, int ans[]) {
    int *st=(int*)malloc(sizeof(int)*n);
    if(!st) exit(1);
    int top=0;
    for(int i=0;i<n;i++){
        ans[i]=0;
        while(top && a[st[top-1]] > a[i]){
            int j=st[--top];
            ans[j]=i-j;
        }
        st[top++]=i;
    }
    free(st);
}`,
  driver: `
int main(void) {
    int n,a[10000],out[10000];
    if(scanf("%d",&n)!=1 || n<1 || n>10000) return 1;
    for(int i=0;i<n;i++) if(scanf("%d",&a[i])!=1) return 1;
    solve(a,n,out);
    for(int i=0;i<n;i++) printf("%d ",out[i]);
    return 0;
}`,
  cases: [
    ["5\n5 5 3 4 1", "2 1 2 1 0"],
    ["1\n8", "0"],
    ["4\n1 2 3 4", "0 0 0 0"],
    ["4\n7 7 7 7", "0 0 0 0"],
    ["5\n-1 2 3 2 -5", "4 3 1 1 0"],
    ["4\n4 3 2 1", "1 1 1 0"],
  ],
};
const graph: Lab = {
  id: "x-dag",
  title: "先修关系与最少学期",
  word: "for",
  prompt:
    "有 n 门课，编号 0 到 n−1。边 u→v 表示 v 最早在 u 完成后的下一学期学习。每门课耗时一学期，每学期可同时学习任意多门。给出完成全部课程的最少学期数，有环返回 -1。输入 n m 后有 m 对 u v，1 ≤ n ≤ 100，邻接矩阵 g 已初始化，无重边。写出思路、函数和复杂度。",
  question: "0→2、1→2、2→3，最少几个学期？",
  right: "3",
  wrong: "4",
  anchor: "int end=tail",
  why: "入度为零的课可以同一学期完成。每轮先记下队尾，本轮新解锁的课必须等到下一轮。处理数不足 n 就存在环。",
  task: "增加一条从 3 到 0 的边，再把所有边删掉，比较输出。",
  cost: "邻接矩阵扫描用时 O(n²)，除输入外空间 O(n)。",
  pre: "#include <stdio.h>\n#define MAX 100\n",
  stub: "int solve(int n, int g[][MAX])",
  solution: `int solve(int n, int g[][MAX]) {
    int deg[MAX]={0},q[MAX],head=0,tail=0,terms=0;
    for(int u=0;u<n;u++)
        for(int v=0;v<n;v++) deg[v]+=g[u][v];
    for(int v=0;v<n;v++) if(!deg[v]) q[tail++]=v;
    while(head<tail){
        int end=tail;
        terms++;
        while(head<end){
            int u=q[head++];
            for(int v=0;v<n;v++)
                if(g[u][v] && --deg[v]==0) q[tail++]=v;
        }
    }
    return head==n ? terms : -1;
}`,
  driver: `
int main(void) {
    int n,m,g[MAX][MAX]={0};
    if(scanf("%d%d",&n,&m)!=2 || n<1 || n>MAX || m<0 || m>n*n) return 1;
    for(int i=0;i<m;i++){
        int u,v;
        if(scanf("%d%d",&u,&v)!=2 || u<0 || v<0 || u>=n || v>=n) return 1;
        g[u][v]=1;
    }
    printf("%d",solve(n,g));
    return 0;
}`,
  cases: [
    ["4 3\n0 2\n1 2\n2 3", "3"],
    ["3 0", "1"],
    ["3 3\n0 1\n1 2\n2 0", "-1"],
    ["5 3\n2 1\n1 3\n0 3", "3"],
    ["1 0", "1"],
    ["4 2\n3 1\n1 3", "-1"],
  ],
};
export const challenges = [range, list, mono, graph];
export const program = (lab: Lab, answer = lab.solution) =>
  lab.pre + "\n" + answer + "\n" + lab.driver;
