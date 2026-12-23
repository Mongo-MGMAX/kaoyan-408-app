// Four additional, independent exercises for each unit. IDs match curriculum.ts.
export default {
  "ds-bst": [
    {
      title: "最小键",
      inputs: ["6 8 4 12 2 6 10", "3 2 4 5"],
      outputs: ["2", "2"],
      wrong: "4",
      why: "任意左子树都比根小，连续向左走到尽头就是整棵树的最小键。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。按给定次序插入严格 BST，键互异。至少两个键。",
      anchor: "while (root->left)",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *left, *right;
} Node;
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    Node t[40] = {0}, *root = NULL;
    for (int i = 0; i < n; i++) {
        t[i].x = a[i];
        Node **p = &root;
        while (*p) {
            if (a[i] == (*p)->x)
                return 1;
            p = a[i] < (*p)->x ? &(*p)->left : &(*p)->right;
        }
        *p = t + i;
    }
    // 关键一步
    while (root->left)
        root = root->left;
    printf("%d", root->x);
    return 0;
}`,
    },
    {
      title: "搜索 6 要比较几次",
      inputs: ["6 8 4 12 2 6 10", "3 2 4 5"],
      outputs: ["3", "3"],
      wrong: "2",
      why: "每访问一个非空结点记一次。命中结束，未命中时不计算空指针。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。按给定次序插入严格 BST，键互异。至少两个键。",
      anchor: "root = 6 < root->x ? root->left : root->right;",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *left, *right;
} Node;
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    Node t[40] = {0}, *root = NULL;
    for (int i = 0; i < n; i++) {
        t[i].x = a[i];
        Node **p = &root;
        while (*p) {
            if (a[i] == (*p)->x)
                return 1;
            p = a[i] < (*p)->x ? &(*p)->left : &(*p)->right;
        }
        *p = t + i;
    }
    int count = 0;
    while (root) {
        count++;
        if (root->x == 6)
            break;
        // 关键一步
        root = 6 < root->x ? root->left : root->right;
    }
    printf("%d", count);
    return 0;
}`,
    },
    {
      title: "中序找第二小键",
      inputs: ["6 8 4 12 2 6 10", "3 2 4 5"],
      outputs: ["4", "4"],
      wrong: "6",
      why: "中序递归按升序访问，所有递归层共用同一个倒计数。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。按给定次序插入严格 BST，键互异。至少两个键。",
      anchor: "if (--*k == 0)",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *left, *right;
} Node;
void visit(Node *p, int *k) {
    if (!p || !*k)
        return;
    visit(p->left, k);
    if (*k == 0)
        return;
    // 关键一步
    if (--*k == 0)
        printf("%d", p->x);
    visit(p->right, k);
}
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    Node t[40] = {0}, *root = NULL;
    for (int i = 0; i < n; i++) {
        t[i].x = a[i];
        Node **p = &root;
        while (*p) {
            if (a[i] == (*p)->x)
                return 1;
            p = a[i] < (*p)->x ? &(*p)->left : &(*p)->right;
        }
        *p = t + i;
    }
    if (n < 2)
        return 1;
    int k = 2;
    visit(root, &k);
    return 0;
}`,
    },
    {
      title: "倒序列出所有键",
      inputs: ["6 8 4 12 2 6 10", "3 2 4 5"],
      outputs: ["12 10 8 6 4 2", "5 4 2"],
      wrong: "12 8 10 6 4 2",
      why: "调换中序遍历的左右访问顺序，就会先遇到更大的键。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。按给定次序插入严格 BST，键互异。至少两个键。",
      anchor: "visit(p->right);",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *left, *right;
} Node;
void visit(Node *p) {
    if (!p)
        return;
    // 关键一步
    visit(p->right);
    printf("%d ", p->x);
    visit(p->left);
}
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    Node t[40] = {0}, *root = NULL;
    for (int i = 0; i < n; i++) {
        t[i].x = a[i];
        Node **p = &root;
        while (*p) {
            if (a[i] == (*p)->x)
                return 1;
            p = a[i] < (*p)->x ? &(*p)->left : &(*p)->right;
        }
        *p = t + i;
    }
    visit(root);
    return 0;
}`,
    },
  ],
  "ds-avl-rotate": [
    {
      title: "LL 型右旋后的根与右孩子",
      inputs: ["2 4 6", "3 7 9"],
      outputs: ["4 6", "7 9"],
      wrong: "2 4",
      why: "最大键为根，另外两个依次向左。右旋让中间键成为新根，原根变为右孩子。",
      hint: "输入严格递增的三个键 a、b、c，代码按题目指定的失衡类型连树。",
      anchor: "Node *r = right(&z);",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *left, *right;
} Node;
Node *left(Node *p) {
    Node *q = p->right;
    p->right = q->left;
    q->left = p;
    return q;
}
Node *right(Node *p) {
    Node *q = p->left;
    p->left = q->right;
    q->right = p;
    return q;
}
int main(void) {
    int a, b, c;
    if (scanf("%d%d%d", &a, &b, &c) != 3 || a >= b || b >= c)
        return 1;
    Node x = {a, NULL, NULL}, y = {b, NULL, NULL}, z = {c, NULL, NULL};
    z.left = &y;
    y.left = &x;
    // 关键一步
    Node *r = right(&z);
    printf("%d %d", r->x, r->right->x);
    return 0;
}`,
    },
    {
      title: "RR 型左旋后的根与左孩子",
      inputs: ["2 4 6", "3 7 9"],
      outputs: ["4 2", "7 3"],
      wrong: "6 4",
      why: "最小键为根，另外两个依次向右。左旋让旧根成为中间键的左孩子。",
      hint: "输入严格递增的三个键 a、b、c，代码按题目指定的失衡类型连树。",
      anchor: "Node *r = left(&x);",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *left, *right;
} Node;
Node *left(Node *p) {
    Node *q = p->right;
    p->right = q->left;
    q->left = p;
    return q;
}
Node *right(Node *p) {
    Node *q = p->left;
    p->left = q->right;
    q->right = p;
    return q;
}
int main(void) {
    int a, b, c;
    if (scanf("%d%d%d", &a, &b, &c) != 3 || a >= b || b >= c)
        return 1;
    Node x = {a, NULL, NULL}, y = {b, NULL, NULL}, z = {c, NULL, NULL};
    x.right = &y;
    y.right = &z;
    // 关键一步
    Node *r = left(&x);
    printf("%d %d", r->x, r->left->x);
    return 0;
}`,
    },
    {
      title: "LR 双旋后的先序",
      inputs: ["2 4 6", "3 7 9"],
      outputs: ["4 2 6", "7 3 9"],
      wrong: "2 4 6",
      why: "先左旋左孩子把折线拉直，再右旋原根。中序关系始终保持。",
      hint: "输入严格递增的三个键 a、b、c，代码按题目指定的失衡类型连树。",
      anchor: "z.left = left(z.left);",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *left, *right;
} Node;
Node *left(Node *p) {
    Node *q = p->right;
    p->right = q->left;
    q->left = p;
    return q;
}
Node *right(Node *p) {
    Node *q = p->left;
    p->left = q->right;
    q->right = p;
    return q;
}
int main(void) {
    int a, b, c;
    if (scanf("%d%d%d", &a, &b, &c) != 3 || a >= b || b >= c)
        return 1;
    Node x = {a, NULL, NULL}, y = {b, NULL, NULL}, z = {c, NULL, NULL};
    z.left = &x;
    x.right = &y;
    // 关键一步
    z.left = left(z.left);
    Node *r = right(&z);
    printf("%d %d %d", r->x, r->left->x, r->right->x);
    return 0;
}`,
    },
    {
      title: "RL 双旋后的后序",
      inputs: ["2 4 6", "3 7 9"],
      outputs: ["2 6 4", "3 9 7"],
      wrong: "4 2 6",
      why: "先右旋右孩子再左旋根，后序要按左、右、根输出。",
      hint: "输入严格递增的三个键 a、b、c，代码按题目指定的失衡类型连树。",
      anchor: "x.right = right(x.right);",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *left, *right;
} Node;
Node *left(Node *p) {
    Node *q = p->right;
    p->right = q->left;
    q->left = p;
    return q;
}
Node *right(Node *p) {
    Node *q = p->left;
    p->left = q->right;
    q->right = p;
    return q;
}
int main(void) {
    int a, b, c;
    if (scanf("%d%d%d", &a, &b, &c) != 3 || a >= b || b >= c)
        return 1;
    Node x = {a, NULL, NULL}, y = {b, NULL, NULL}, z = {c, NULL, NULL};
    x.right = &z;
    z.left = &y;
    // 关键一步
    x.right = right(x.right);
    Node *r = left(&x);
    printf("%d %d %d", r->left->x, r->right->x, r->x);
    return 0;
}`,
    },
  ],
  "ds-quick": [
    {
      title: "末项为枢轴，严格小于区的长度",
      inputs: ["6 4 1 4 2 8 4", "3 2 3 1"],
      outputs: ["2", "0"],
      wrong: "4",
      why: "只统计严格小于末项的元素，相等元素不计入。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。至少三项。",
      anchor: "if (a[i] < a[n - 1])",
      code: String.raw`#include <stdio.h>
void swap(int *x, int *y) {
    int t = *x;
    *x = *y;
    *y = t;
}
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    int count = 0;
    for (int i = 0; i < n - 1; i++) {
        // 关键一步
        if (a[i] < a[n - 1])
            count++;
    }
    printf("%d", count);
    return 0;
}`,
    },
    {
      title: "等于枢轴也放左侧的最终下标",
      inputs: ["6 4 1 4 2 8 4", "3 2 3 1"],
      outputs: ["4", "0"],
      wrong: "2",
      why: "把小于等于枢轴的元素依次交换到前面，再把末项放入空出的下标。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。至少三项。",
      anchor: "if (a[i] <= a[n - 1])",
      code: String.raw`#include <stdio.h>
void swap(int *x, int *y) {
    int t = *x;
    *x = *y;
    *y = t;
}
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    int w = 0;
    for (int i = 0; i < n - 1; i++) {
        // 关键一步
        if (a[i] <= a[n - 1])
            swap(&a[w++], &a[i]);
    }
    swap(&a[w], &a[n - 1]);
    printf("%d", w);
    return 0;
}`,
    },
    {
      title: "三向划分的等值段长度",
      inputs: ["6 4 1 4 2 8 4", "3 2 3 1"],
      outputs: ["3", "1"],
      wrong: "2",
      why: "维护小于、等于、待查、大于四段。换入右侧未知元素时检查指针不动。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。至少三项。",
      anchor: "else if (a[i] > p)",
      code: String.raw`#include <stdio.h>
void swap(int *x, int *y) {
    int t = *x;
    *x = *y;
    *y = t;
}
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    int p = a[n - 1], l = 0, i = 0, r = n - 1;
    while (i <= r) {
        if (a[i] < p)
            swap(&a[l++], &a[i++]);
        // 关键一步
        else if (a[i] > p)
            swap(&a[i], &a[r--]);
        else
            i++;
    }
    printf("%d", r - l + 1);
    return 0;
}`,
    },
    {
      title: "快速选择第三小值",
      inputs: ["6 4 1 4 2 8 4", "3 2 3 1"],
      outputs: ["4", "3"],
      wrong: "2",
      why: "一次划分只确定枢轴的最终位置，只需继续处理包含目标下标 2 的一边。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。至少三项。",
      anchor: "if (k == 2)",
      code: String.raw`#include <stdio.h>
void swap(int *x, int *y) {
    int t = *x;
    *x = *y;
    *y = t;
}
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    if (n < 3)
        return 1;
    int l = 0, r = n - 1;
    while (l < r) {
        int k = l;
        for (int i = l; i < r; i++)
            if (a[i] < a[r])
                swap(&a[k++], &a[i]);
        swap(&a[k], &a[r]);
        // 关键一步
        if (k == 2)
            break;
        if (k < 2)
            l = k + 1;
        else
            r = k - 1;
    }
    printf("%d", a[2]);
    return 0;
}`,
    },
  ],
  "ds-merge": [
    {
      title: "稳定归并的来源顺序",
      inputs: ["1 4 6 2 4 5", "1 2 3 4 5 6"],
      outputs: ["ABABBA", "AAABBB"],
      wrong: "ABBABA",
      why: "相等时先拿左段。每拿一个元素就输出它来自 A 还是 B。",
      hint: "先输入 A 的三个升序整数，再输入 B 的三个升序整数。",
      anchor: "if (j == 6 || (i < 3 && a[i] <= a[j])) {",
      code: String.raw`#include <stdio.h>

int main(void) {
    int a[6];
    for (int k = 0; k < 6; k++)
        if (scanf("%d", &a[k]) != 1)
            return 1;
    int i = 0, j = 3;
    while (i < 3 || j < 6) {
        // 关键一步
        if (j == 6 || (i < 3 && a[i] <= a[j])) {
            putchar('A');
            i++;
        } else {
            putchar('B');
            j++;
        }
    }
    return 0;
}`,
    },
    {
      title: "归并期间的比较次数",
      inputs: ["1 4 6 2 4 5", "1 2 3 4 5 6"],
      outputs: ["5", "3"],
      wrong: "6",
      why: "任一段先用完就停止比较，尾部直接复制。",
      hint: "先输入 A 的三个升序整数，再输入 B 的三个升序整数。",
      anchor: "while (i < 3 && j < 6) {",
      code: String.raw`#include <stdio.h>

int main(void) {
    int a[6];
    for (int k = 0; k < 6; k++)
        if (scanf("%d", &a[k]) != 1)
            return 1;
    int i = 0, j = 3;
    int c = 0;
    // 关键一步
    while (i < 3 && j < 6) {
        c++;
        if (a[i] <= a[j])
            i++;
        else
            j++;
    }
    printf("%d", c);
    return 0;
}`,
    },
    {
      title: "跨段逆序对数",
      inputs: ["1 4 6 2 4 5", "1 2 3 4 5 6"],
      outputs: ["4", "0"],
      wrong: "5",
      why: "右段当前值更小时，左段从 i 开始的所有剩余值都能与它组成逆序对。",
      hint: "先输入 A 的三个升序整数，再输入 B 的三个升序整数。",
      anchor: "count += 3 - i;",
      code: String.raw`#include <stdio.h>

int main(void) {
    int a[6];
    for (int k = 0; k < 6; k++)
        if (scanf("%d", &a[k]) != 1)
            return 1;
    int i = 0, j = 3;
    int count = 0;
    while (i < 3 && j < 6) {
        if (a[i] <= a[j])
            i++;
        else {
            // 关键一步
            count += 3 - i;
            j++;
        }
    }
    printf("%d", count);
    return 0;
}`,
    },
    {
      title: "归并去重后的长度",
      inputs: ["1 4 6 2 4 5", "1 2 3 4 5 6"],
      outputs: ["5", "6"],
      wrong: "6",
      why: "每次只保留和上一个输出值不同的数，第一项无条件保留。",
      hint: "先输入 A 的三个升序整数，再输入 B 的三个升序整数。",
      anchor: "if (!k || b[k - 1] != x)",
      code: String.raw`#include <stdio.h>

int main(void) {
    int a[6];
    for (int k = 0; k < 6; k++)
        if (scanf("%d", &a[k]) != 1)
            return 1;
    int i = 0, j = 3;
    int k = 0, b[6];
    while (i < 3 || j < 6) {
        int x = j == 6 || (i < 3 && a[i] <= a[j]) ? a[i++] : a[j++];
        // 关键一步
        if (!k || b[k - 1] != x)
            b[k++] = x;
    }
    printf("%d", k);
    return 0;
}`,
    },
  ],
  "ds-heapsort-c": [
    {
      title: "最后一个非叶结点的下标",
      inputs: ["6 4 7 3 8 5 9", "3 3 2 1"],
      outputs: ["2", "0"],
      wrong: "3",
      why: "下标从零开始，最后一项的父结点就是最后一个非叶结点。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。至少两项。",
      anchor: 'printf("%d", (n - 2) / 2);',
      code: String.raw`#include <stdio.h>
void swap(int *x, int *y) {
    int t = *x;
    *x = *y;
    *y = t;
}
void down(int a[], int n, int i) {
    while (2 * i + 1 < n) {
        int j = 2 * i + 1;
        if (j + 1 < n && a[j + 1] > a[j])
            j++;
        if (a[i] >= a[j])
            break;
        swap(a + i, a + j);
        i = j;
    }
}
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    if (n < 2)
        return 1;
    // 关键一步
    printf("%d", (n - 2) / 2);
    return 0;
}`,
    },
    {
      title: "自底向上建大根堆",
      inputs: ["6 4 7 3 8 5 9", "3 3 2 1"],
      outputs: ["9", "3"],
      wrong: "8",
      why: "从最后一个非叶结点向前下沉，根最终保存最大元素。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。至少两项。",
      anchor: "for (int i = n / 2 - 1; i >= 0; i--)",
      code: String.raw`#include <stdio.h>
void swap(int *x, int *y) {
    int t = *x;
    *x = *y;
    *y = t;
}
void down(int a[], int n, int i) {
    while (2 * i + 1 < n) {
        int j = 2 * i + 1;
        if (j + 1 < n && a[j + 1] > a[j])
            j++;
        if (a[i] >= a[j])
            break;
        swap(a + i, a + j);
        i = j;
    }
}
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    // 关键一步
    for (int i = n / 2 - 1; i >= 0; i--)
        down(a, n, i);
    printf("%d", a[0]);
    return 0;
}`,
    },
    {
      title: "移走堆顶后的最大值",
      inputs: ["6 4 7 3 8 5 9", "3 3 2 1"],
      outputs: ["8", "2"],
      wrong: "9",
      why: "把最大值换到末尾，再只对剩余部分下沉。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。至少两项。",
      anchor: "down(a, n - 1, 0);",
      code: String.raw`#include <stdio.h>
void swap(int *x, int *y) {
    int t = *x;
    *x = *y;
    *y = t;
}
void down(int a[], int n, int i) {
    while (2 * i + 1 < n) {
        int j = 2 * i + 1;
        if (j + 1 < n && a[j + 1] > a[j])
            j++;
        if (a[i] >= a[j])
            break;
        swap(a + i, a + j);
        i = j;
    }
}
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    if (n < 2)
        return 1;
    for (int i = n / 2 - 1; i >= 0; i--)
        down(a, n, i);
    swap(a, a + n - 1);
    // 关键一步
    down(a, n - 1, 0);
    printf("%d", a[0]);
    return 0;
}`,
    },
    {
      title: "逐个插入时的上浮交换次数",
      inputs: ["6 4 7 3 8 5 9", "3 3 2 1"],
      outputs: ["5", "0"],
      wrong: "6",
      why: "新元素沿父链上移一次就记一次，遇到更大的父结点立即停止。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。至少两项。",
      anchor: "j = (j - 1) / 2;",
      code: String.raw`#include <stdio.h>
void swap(int *x, int *y) {
    int t = *x;
    *x = *y;
    *y = t;
}
void down(int a[], int n, int i) {
    while (2 * i + 1 < n) {
        int j = 2 * i + 1;
        if (j + 1 < n && a[j + 1] > a[j])
            j++;
        if (a[i] >= a[j])
            break;
        swap(a + i, a + j);
        i = j;
    }
}
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    int count = 0;
    for (int i = 1; i < n; i++) {
        int j = i;
        while (j > 0 && a[j] > a[(j - 1) / 2]) {
            swap(a + j, a + (j - 1) / 2);
            // 关键一步
            j = (j - 1) / 2;
            count++;
        }
    }
    printf("%d", count);
    return 0;
}`,
    },
  ],
};
