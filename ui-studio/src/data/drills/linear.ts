// Four additional, independent exercises for each unit. IDs match curriculum.ts.
export default {
  "ds-list": [
    {
      title: "找出 5 应插入的下标",
      inputs: ["5 1 3 5 7 9", "3 2 4 6"],
      outputs: ["2", "2"],
      wrong: "3",
      why: "从头跳过严格小于 5 的数，停在第一个大于等于 5 的位置。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。本组至少三项，按升序输入。",
      anchor: "while (i < n && a[i] < 5)",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    int i = 0;
    // 关键一步
    while (i < n && a[i] < 5)
        i++;
    printf("%d", i);
    return 0;
}`,
    },
    {
      title: "删除第二项后读新第二项",
      inputs: ["5 1 3 5 7 9", "3 2 4 6"],
      outputs: ["5", "6"],
      wrong: "3",
      why: "从下标 1 开始，右边元素逐一左移填补空位。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。本组至少三项，按升序输入。",
      anchor: "for (int i = 1; i < n - 1; i++)",
      code: String.raw`#include <stdio.h>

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
    // 关键一步
    for (int i = 1; i < n - 1; i++)
        a[i] = a[i + 1];
    n--;
    printf("%d", a[1]);
    return 0;
}`,
    },
    {
      title: "原地保留不超过 5 的元素",
      inputs: ["5 1 3 5 7 9", "3 2 4 6"],
      outputs: ["3", "2"],
      wrong: "2",
      why: "读指针走完整张表，写指针只在保留元素时前进，最终等于新长度。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。本组至少三项，按升序输入。",
      anchor: "if (a[i] <= 5)",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    int w = 0;
    for (int i = 0; i < n; i++) {
        // 关键一步
        if (a[i] <= 5)
            a[w++] = a[i];
    }
    printf("%d", w);
    return 0;
}`,
    },
    {
      title: "循环左移一位",
      inputs: ["5 1 3 5 7 9", "3 2 4 6"],
      outputs: ["3 5 7 9 1", "4 6 2"],
      wrong: "9 1 3 5 7",
      why: "先把首项另存，整体左移后再填回最后一个位置。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。本组至少三项，按升序输入。",
      anchor: "a[n - 1] = first;",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    int first = a[0];
    for (int i = 1; i < n; i++)
        a[i - 1] = a[i];
    // 关键一步
    a[n - 1] = first;
    for (int i = 0; i < n; i++)
        printf("%d ", a[i]);
    return 0;
}`,
    },
  ],
  "ds-reverse": [
    {
      title: "遍历到尾结点",
      inputs: ["5 3 1 4 2 9", "1 8"],
      outputs: ["9", "8"],
      wrong: "2",
      why: "在后继为空时停下，此时指针仍指向最后一个结点。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。",
      anchor: "while (p->next)",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *next;
} Node;
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    Node nodes[40];
    for (int i = 0; i < n; i++) {
        nodes[i].x = a[i];
        nodes[i].next = i + 1 < n ? &nodes[i + 1] : NULL;
    }
    Node *head = nodes;
    Node *p = head;
    // 关键一步
    while (p->next)
        p = p->next;
    printf("%d", p->x);
    return 0;
}`,
    },
    {
      title: "快慢指针找靠右的中点",
      inputs: ["5 3 1 4 2 9", "1 8"],
      outputs: ["4", "8"],
      wrong: "1",
      why: "快指针走两步，慢指针走一步。偶数长度时停在靠右的中点。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。",
      anchor: "while (fast && fast->next) {",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *next;
} Node;
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    Node nodes[40];
    for (int i = 0; i < n; i++) {
        nodes[i].x = a[i];
        nodes[i].next = i + 1 < n ? &nodes[i + 1] : NULL;
    }
    Node *head = nodes;
    Node *slow = head, *fast = head;
    // 关键一步
    while (fast && fast->next) {
        slow = slow->next;
        fast = fast->next->next;
    }
    printf("%d", slow->x);
    return 0;
}`,
    },
    {
      title: "反转最前两项",
      inputs: ["5 3 1 4 2 9", "1 8"],
      outputs: ["1 3 4 2 9", "8"],
      wrong: "9 2 4 1 3",
      why: "首结点先接第三项，再把第二项接到首结点之前。单结点直接保留。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。",
      anchor: "head->next = b->next;",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *next;
} Node;
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    Node nodes[40];
    for (int i = 0; i < n; i++) {
        nodes[i].x = a[i];
        nodes[i].next = i + 1 < n ? &nodes[i + 1] : NULL;
    }
    Node *head = nodes;
    if (head->next) {
        Node *b = head->next;
        // 关键一步
        head->next = b->next;
        b->next = head;
        head = b;
    }
    for (Node *p = head; p; p = p->next)
        printf("%d ", p->x);
    return 0;
}`,
    },
    {
      title: "用递归逆序打印",
      inputs: ["5 3 1 4 2 9", "1 8"],
      outputs: ["9 2 4 1 3", "8"],
      wrong: "3 1 4 2 9",
      why: "先处理后面的链表，再输出当前结点。返回过程中顺序倒转，链本身不变。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。",
      anchor: "show(p->next);",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *next;
} Node;
void show(Node *p) {
    if (!p)
        return;
    // 关键一步
    show(p->next);
    printf("%d ", p->x);
}
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    Node nodes[40];
    for (int i = 0; i < n; i++) {
        nodes[i].x = a[i];
        nodes[i].next = i + 1 < n ? &nodes[i + 1] : NULL;
    }
    Node *head = nodes;
    show(head);
    return 0;
}`,
    },
  ],
  "ds-merge-list": [
    {
      title: "合并时哪个表先用完",
      inputs: ["1 4 7 2 4 6", "1 2 3 4 5 6"],
      outputs: ["B", "A"],
      wrong: "A",
      why: "相等时先取 A。只有被取走的结点所在链表前进一步。",
      hint: "输入两组各三个严格递增的整数，分别构成 A 表和 B 表。",
      anchor: "if (a->x <= b->x)",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *next;
} Node;
int main(void) {
    Node x[6];
    for (int i = 0; i < 6; i++) {
        if (scanf("%d", &x[i].x) != 1)
            return 1;
        x[i].next = i % 3 == 2 ? NULL : &x[i + 1];
    }
    Node *a = x, *b = x + 3;
    while (a && b) {
        // 关键一步
        if (a->x <= b->x)
            a = a->next;
        else
            b = b->next;
    }
    puts(a ? "B" : "A");
    return 0;
}`,
    },
    {
      title: "计算归并键比较次数",
      inputs: ["1 4 7 2 4 6", "1 2 3 4 5 6"],
      outputs: ["5", "3"],
      wrong: "6",
      why: "只在两个链表都非空时比较，剩下部分可以直接接上。",
      hint: "输入两组各三个严格递增的整数，分别构成 A 表和 B 表。",
      anchor: "while (a && b) {",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *next;
} Node;
int main(void) {
    Node x[6];
    for (int i = 0; i < 6; i++) {
        if (scanf("%d", &x[i].x) != 1)
            return 1;
        x[i].next = i % 3 == 2 ? NULL : &x[i + 1];
    }
    Node *a = x, *b = x + 3;
    int c = 0;
    // 关键一步
    while (a && b) {
        c++;
        if (a->x <= b->x)
            a = a->next;
        else
            b = b->next;
    }
    printf("%d", c);
    return 0;
}`,
    },
    {
      title: "两个递增链表的交集大小",
      inputs: ["1 4 7 2 4 6", "1 2 3 4 5 6"],
      outputs: ["1", "0"],
      wrong: "2",
      why: "遇到相等的值同时推进。否则跳过较小值，它不可能在另一个表后面出现。",
      hint: "输入两组各三个严格递增的整数，分别构成 A 表和 B 表。",
      anchor: "if (a->x == b->x) {",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *next;
} Node;
int main(void) {
    Node x[6];
    for (int i = 0; i < 6; i++) {
        if (scanf("%d", &x[i].x) != 1)
            return 1;
        x[i].next = i % 3 == 2 ? NULL : &x[i + 1];
    }
    Node *a = x, *b = x + 3;
    int c = 0;
    while (a && b) {
        // 关键一步
        if (a->x == b->x) {
            c++;
            a = a->next;
            b = b->next;
        } else if (a->x < b->x)
            a = a->next;
        else
            b = b->next;
    }
    printf("%d", c);
    return 0;
}`,
    },
    {
      title: "归并后用头插形成降序",
      inputs: ["1 4 7 2 4 6", "1 2 3 4 5 6"],
      outputs: ["7 6 4 4 2 1", "6 5 4 3 2 1"],
      wrong: "1 2 4 4 6 7",
      why: "每次从两表拿出较小者放在新表最前面，结果自然从大到小。",
      hint: "输入两组各三个严格递增的整数，分别构成 A 表和 B 表。",
      anchor: "t->next = head;",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *next;
} Node;
int main(void) {
    Node x[6];
    for (int i = 0; i < 6; i++) {
        if (scanf("%d", &x[i].x) != 1)
            return 1;
        x[i].next = i % 3 == 2 ? NULL : &x[i + 1];
    }
    Node *a = x, *b = x + 3;
    Node *head = NULL;
    while (a || b) {
        Node **p = !b || (a && a->x <= b->x) ? &a : &b;
        Node *t = *p;
        *p = t->next;
        // 关键一步
        t->next = head;
        head = t;
    }
    for (Node *p = head; p; p = p->next)
        printf("%d ", p->x);
    return 0;
}`,
    },
  ],
  "ds-brackets": [
    {
      title: "最大嵌套深度",
      inputs: ["(()())())", "((())"],
      outputs: ["2", "3"],
      wrong: "3",
      why: "左括号入栈，匹配时出栈。最大栈深就是达到过的最大嵌套深度。",
      hint: "输入只含英文圆括号的字符串，长度不超过 80。",
      anchor: "depth = max(depth, st.size());",
      code: String.raw`#include <algorithm>
#include <iostream>
#include <stack>
#include <string>
using namespace std;

int main(void) {
    string s;
    if (!(cin >> s) || s.size() > 80)
        return 1;
    stack<int> st;
    size_t depth = 0;
    for (char c : s) {
        if (c == '(')
            st.push(1);
        else if (!st.empty())
            st.pop();
        // 关键一步
        depth = max(depth, st.size());
    }
    cout << depth;
    return 0;
}`,
    },
    {
      title: "第一处多余右括号的位置",
      inputs: ["(()())())", "((())"],
      outputs: ["9", "0"],
      wrong: "8",
      why: "从 1 开始编号。遇到右括号且栈为空就无法匹配，没有时输出 0。",
      hint: "输入只含英文圆括号的字符串，长度不超过 80。",
      anchor: "else if (st.empty()) {",
      code: String.raw`#include <iostream>
#include <stack>
#include <string>
using namespace std;

int main(void) {
    string s;
    if (!(cin >> s) || s.size() > 80)
        return 1;
    stack<int> st;
    int pos = 0;
    for (int i = 0; i < (int)s.size(); i++) {
        if (s[i] == '(')
            st.push(i);
        // 关键一步
        else if (st.empty()) {
            pos = i + 1;
            break;
        } else
            st.pop();
    }
    cout << pos;
    return 0;
}`,
    },
    {
      title: "能配成几对括号",
      inputs: ["(()())())", "((())"],
      outputs: ["4", "2"],
      wrong: "5",
      why: "每弹出一个左括号就完成一对，无法配对的右括号直接跳过。",
      hint: "输入只含英文圆括号的字符串，长度不超过 80。",
      anchor: "else if (!st.empty()) {",
      code: String.raw`#include <iostream>
#include <stack>
#include <string>
#include <utility>
using namespace std;

int main(void) {
    string s;
    if (!(cin >> s) || s.size() > 80)
        return 1;
    stack<int> st;
    int pairs = 0;
    for (char c : s) {
        if (c == '(')
            st.push(1);
        // 关键一步
        else if (!st.empty()) {
            st.pop();
            pairs++;
        }
    }
    cout << pairs;
    return 0;
}`,
    },
    {
      title: "最少补入几个括号",
      inputs: ["(()())())", "((())"],
      outputs: ["1", "1"],
      wrong: "0",
      why: "孤立的右括号需在前面补左括号，留在栈里的左括号需在末尾补右括号。",
      hint: "输入只含英文圆括号的字符串，长度不超过 80。",
      anchor: "cout << missing + st.size();",
      code: String.raw`#include <iostream>
#include <stack>
#include <string>
using namespace std;

int main(void) {
    string s;
    if (!(cin >> s) || s.size() > 80)
        return 1;
    stack<int> st;
    int missing = 0;
    for (char c : s) {
        if (c == '(')
            st.push(1);
        else if (st.empty())
            missing++;
        else
            st.pop();
    }
    // 关键一步
    cout << missing + st.size();
    return 0;
}`,
    },
  ],
  "ds-tree": [
    {
      title: "递归中序遍历",
      inputs: ["5 1 2 3 4 5", "1 7"],
      outputs: ["4 2 5 1 3", "7"],
      wrong: "1 2 4 5 3",
      why: "先递归访问左子树，再输出根，最后访问右子树。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。依次填入完全二叉树的层序位置。",
      anchor: 'printf("%d ", p->x);',
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *left, *right;
} Node;
void visit(Node *p) {
    if (!p)
        return;
    visit(p->left);
    // 关键一步
    printf("%d ", p->x);
    visit(p->right);
}
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    Node t[40] = {0};
    for (int i = 0; i < n; i++) {
        t[i].x = a[i];
        if (2 * i + 1 < n)
            t[i].left = &t[2 * i + 1];
        if (2 * i + 2 < n)
            t[i].right = &t[2 * i + 2];
    }
    visit(t);
    return 0;
}`,
    },
    {
      title: "递归统计叶结点",
      inputs: ["5 1 2 3 4 5", "1 7"],
      outputs: ["3", "1"],
      wrong: "2",
      why: "两个孩子都为空才是叶结点。空指针不代表叶子。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。依次填入完全二叉树的层序位置。",
      anchor: "if (!p->left && !p->right)",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *left, *right;
} Node;
int leaves(Node *p) {
    if (!p)
        return 0;
    // 关键一步
    if (!p->left && !p->right)
        return 1;
    return leaves(p->left) + leaves(p->right);
}
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    Node t[40] = {0};
    for (int i = 0; i < n; i++) {
        t[i].x = a[i];
        if (2 * i + 1 < n)
            t[i].left = &t[2 * i + 1];
        if (2 * i + 2 < n)
            t[i].right = &t[2 * i + 2];
    }
    printf("%d", leaves(t));
    return 0;
}`,
    },
    {
      title: "求二叉树的层数",
      inputs: ["5 1 2 3 4 5", "1 7"],
      outputs: ["3", "1"],
      wrong: "2",
      why: "空树高零。非空树取较高的子树再加一层。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。依次填入完全二叉树的层序位置。",
      anchor: "return 1 + (l > r ? l : r);",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *left, *right;
} Node;
int height(Node *p) {
    if (!p)
        return 0;
    int l = height(p->left), r = height(p->right);
    // 关键一步
    return 1 + (l > r ? l : r);
}
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    Node t[40] = {0};
    for (int i = 0; i < n; i++) {
        t[i].x = a[i];
        if (2 * i + 1 < n)
            t[i].left = &t[2 * i + 1];
        if (2 * i + 2 < n)
            t[i].right = &t[2 * i + 2];
    }
    printf("%d", height(t));
    return 0;
}`,
    },
    {
      title: "镜像树的先序遍历",
      inputs: ["5 1 2 3 4 5", "1 7"],
      outputs: ["1 3 2 5 4", "7"],
      wrong: "1 3 2 4 5",
      why: "无需真的修改指针，按根、右、左递归就能得到镜像后的先序。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。依次填入完全二叉树的层序位置。",
      anchor: "visit(p->right);",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *left, *right;
} Node;
void visit(Node *p) {
    if (!p)
        return;
    printf("%d ", p->x);
    // 关键一步
    visit(p->right);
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
    Node t[40] = {0};
    for (int i = 0; i < n; i++) {
        t[i].x = a[i];
        if (2 * i + 1 < n)
            t[i].left = &t[2 * i + 1];
        if (2 * i + 2 < n)
            t[i].right = &t[2 * i + 2];
    }
    visit(t);
    return 0;
}`,
    },
  ],
  "ds-level": [
    {
      title: "每层最左边的值",
      inputs: ["6 1 2 3 4 5 6", "1 9"],
      outputs: ["1 2 4", "9"],
      wrong: "1 3 6",
      why: "每层开始时队首是最左边的结点。先记下本层大小，避免处理新入队的孩子。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。按完全二叉树层序给值。",
      anchor: 'cout << a[q.front()] << " ";',
      code: String.raw`#include <iostream>
#include <queue>
#include <vector>
using namespace std;

int main(void) {
    int n;
    if (!(cin >> n) || n < 1 || n > 40)
        return 1;
    vector<int> a(n);
    for (int &x : a)
        if (!(cin >> x) || x < -1000 || x > 1000)
            return 1;
    queue<int> q;
    q.push(0);
    while (!q.empty()) {
        // 关键一步
        cout << a[q.front()] << " ";
        int k = q.size();
        while (k--) {
            int i = q.front();
            q.pop();
            if (2 * i + 1 < n)
                q.push(2 * i + 1);
            if (2 * i + 2 < n)
                q.push(2 * i + 2);
        }
    }
    return 0;
}`,
    },
    {
      title: "每层最右边的值",
      inputs: ["6 1 2 3 4 5 6", "1 9"],
      outputs: ["1 3 6", "9"],
      wrong: "1 2 4",
      why: "按从左到右入队，每层开始时的队尾就是本层最右结点。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。按完全二叉树层序给值。",
      anchor: 'cout << a[q.back()] << " ";',
      code: String.raw`#include <iostream>
#include <queue>
#include <vector>
using namespace std;

int main(void) {
    int n;
    if (!(cin >> n) || n < 1 || n > 40)
        return 1;
    vector<int> a(n);
    for (int &x : a)
        if (!(cin >> x) || x < -1000 || x > 1000)
            return 1;
    queue<int> q;
    q.push(0);
    while (!q.empty()) {
        // 关键一步
        cout << a[q.back()] << " ";
        int k = q.size();
        while (k--) {
            int i = q.front();
            q.pop();
            if (2 * i + 1 < n)
                q.push(2 * i + 1);
            if (2 * i + 2 < n)
                q.push(2 * i + 2);
        }
    }
    return 0;
}`,
    },
    {
      title: "树的最大层宽",
      inputs: ["6 1 2 3 4 5 6", "1 9"],
      outputs: ["3", "1"],
      wrong: "4",
      why: "只在一层开始时统计队列长度，避免把两层的结点一起数进去。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。按完全二叉树层序给值。",
      anchor: "width = max(width, k);",
      code: String.raw`#include <algorithm>
#include <iostream>
#include <queue>
#include <vector>
using namespace std;

int main(void) {
    int n;
    if (!(cin >> n) || n < 1 || n > 40)
        return 1;
    vector<int> a(n);
    for (int &x : a)
        if (!(cin >> x) || x < -1000 || x > 1000)
            return 1;
    queue<int> q;
    q.push(0);
    int width = 0;
    while (!q.empty()) {
        int k = q.size();
        // 关键一步
        width = max(width, k);
        while (k--) {
            int i = q.front();
            q.pop();
            if (2 * i + 1 < n)
                q.push(2 * i + 1);
            if (2 * i + 2 < n)
                q.push(2 * i + 2);
        }
    }
    cout << width;
    return 0;
}`,
    },
    {
      title: "最后一层的元素和",
      inputs: ["6 1 2 3 4 5 6", "1 9"],
      outputs: ["15", "9"],
      wrong: "21",
      why: "每进入新的一层就将和归零，循环结束时只留下最后一层的和。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。按完全二叉树层序给值。",
      anchor: "sum = 0;",
      code: String.raw`#include <iostream>
#include <queue>
#include <vector>
using namespace std;

int main(void) {
    int n;
    if (!(cin >> n) || n < 1 || n > 40)
        return 1;
    vector<int> a(n);
    for (int &x : a)
        if (!(cin >> x) || x < -1000 || x > 1000)
            return 1;
    queue<int> q;
    q.push(0);
    int sum = 0;
    while (!q.empty()) {
        // 关键一步
        sum = 0;
        int k = q.size();
        while (k--) {
            int i = q.front();
            q.pop();
            sum += a[i];
            if (2 * i + 1 < n)
                q.push(2 * i + 1);
            if (2 * i + 2 < n)
                q.push(2 * i + 2);
        }
    }
    cout << sum;
    return 0;
}`,
    },
  ],
  "ds-kmp-nextval": [
    {
      title: "最长相等真前后缀长度",
      inputs: ["ababab", "abcab"],
      outputs: ["4", "2"],
      wrong: "2",
      why: "这里 pi 从零开始存储长度。最后一格描述整个串，前后缀可以重叠。",
      hint: "输入一个长度不超过 63 的非空英文串。pi 表记录长度，next 表记录位置。",
      anchor: 'printf("%d", pi[n - 1]);',
      code: String.raw`#include <stdio.h>
#include <string.h>

int main(void) {
    char s[64];
    if (scanf("%63s", s) != 1)
        return 1;
    int n = strlen(s), pi[64] = {0};
    for (int i = 1; i < n; i++) {
        int j = pi[i - 1];
        while (j && s[i] != s[j])
            j = pi[j - 1];
        if (s[i] == s[j])
            j++;
        pi[i] = j;
    }
    // 关键一步
    printf("%d", pi[n - 1]);
    return 0;
}`,
    },
    {
      title: "能完整拼出串的最短块长",
      inputs: ["ababab", "abcab"],
      outputs: ["2", "5"],
      wrong: "4",
      why: "用长度减最长公共真前后缀的长度得到候选周期，还必须整除串长。",
      hint: "输入一个长度不超过 63 的非空英文串。pi 表记录长度，next 表记录位置。",
      anchor: 'printf("%d", n % period == 0 ? period : n);',
      code: String.raw`#include <stdio.h>
#include <string.h>

int main(void) {
    char s[64];
    if (scanf("%63s", s) != 1)
        return 1;
    int n = strlen(s), pi[64] = {0};
    for (int i = 1; i < n; i++) {
        int j = pi[i - 1];
        while (j && s[i] != s[j])
            j = pi[j - 1];
        if (s[i] == s[j])
            j++;
        pi[i] = j;
    }
    int period = n - pi[n - 1];
    // 关键一步
    printf("%d", n % period == 0 ? period : n);
    return 0;
}`,
    },
    {
      title: "真前后缀共有几种非零长度",
      inputs: ["ababab", "abcab"],
      outputs: ["2", "1"],
      wrong: "4",
      why: "从最大长度开始沿前缀表回退，每次得到下一个更短的公共真前后缀。",
      hint: "输入一个长度不超过 63 的非空英文串。pi 表记录长度，next 表记录位置。",
      anchor: "for (int j = pi[n - 1]; j > 0; j = pi[j - 1])",
      code: String.raw`#include <stdio.h>
#include <string.h>

int main(void) {
    char s[64];
    if (scanf("%63s", s) != 1)
        return 1;
    int n = strlen(s), pi[64] = {0};
    for (int i = 1; i < n; i++) {
        int j = pi[i - 1];
        while (j && s[i] != s[j])
            j = pi[j - 1];
        if (s[i] == s[j])
            j++;
        pi[i] = j;
    }
    int count = 0;
    // 关键一步
    for (int j = pi[n - 1]; j > 0; j = pi[j - 1])
        count++;
    printf("%d", count);
    return 0;
}`,
    },
    {
      title: "输出从 1 编号的 next 表",
      inputs: ["ababab", "abcab"],
      outputs: ["0 1 1 2 3 4", "0 1 1 1 2"],
      wrong: "0 0 1 2 3 4",
      why: "第一个位置失配时记 0。位置 i 之前已匹配 i−1 个字符，取对应的前缀长度再加 1。",
      hint: "输入一个长度不超过 63 的非空英文串。pi 表记录长度，next 表记录位置。",
      anchor: "for (int i = 2; i <= n; i++)",
      code: String.raw`#include <stdio.h>
#include <string.h>

int main(void) {
    char s[64];
    if (scanf("%63s", s) != 1)
        return 1;
    int n = strlen(s), pi[64] = {0};
    for (int i = 1; i < n; i++) {
        int j = pi[i - 1];
        while (j && s[i] != s[j])
            j = pi[j - 1];
        if (s[i] == s[j])
            j++;
        pi[i] = j;
    }
    printf("0");
    // 关键一步
    for (int i = 2; i <= n; i++)
        printf(" %d", pi[i - 2] + 1);
    return 0;
}`,
    },
  ],
};
