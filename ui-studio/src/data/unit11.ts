export default [
  {
    "id": "cpp-vector",
    "title": "动态数组 vector",
    "word": "vector",
    "q": "在 4、8 的末尾追加 6，back() 是几？",
    "right": "6",
    "wrong": "8",
    "anchor": "push_back",
    "why": "push_back 在末尾添加元素，back 读取末尾的值。",
    "task": "将 back() 换成 size()，看看有几个元素。",
    "code": "#include <iostream>\nusing namespace std;\n#include <vector>\n\nint main(void) {\n    vector<int> a = {4, 8};\n    a.push_back(6);\n    cout << a.back();\n    return 0;\n}\n",
    "language": "cpp",
    "cases": [
      [
        "",
        "6"
      ]
    ]
  },
  {
    "id": "cpp-string",
    "title": "字符串 string",
    "word": "string",
    "q": "从下标 1 取两个字符，abcd 会得到什么？",
    "right": "bc",
    "wrong": "ab",
    "anchor": "substr",
    "why": "substr 的第一个参数是起始下标，第二个是字符个数。",
    "task": "把长度改为 3，观察结果。",
    "code": "#include <iostream>\nusing namespace std;\n#include <string>\n\nint main(void) {\n    string s;\n    if (!(cin >> s)) return 1;\n    cout << s.substr(1, 2);\n    return 0;\n}\n",
    "language": "cpp",
    "cases": [
      [
        "abcd",
        "bc"
      ],
      [
        "hello",
        "el"
      ]
    ]
  },
  {
    "id": "cpp-stack",
    "title": "栈 stack",
    "word": "stack",
    "q": "依次压入 3、8、5，弹出一次后栈顶是谁？",
    "right": "8",
    "wrong": "3",
    "anchor": "s.pop",
    "why": "栈后进先出。pop 删除栈顶，top 读取新的栈顶。",
    "task": "再弹出一次，然后查看栈顶。",
    "code": "#include <iostream>\nusing namespace std;\n#include <stack>\n\nint main(void) {\n    stack<int> s;\n    s.push(3);\n    s.push(8);\n    s.push(5);\n    s.pop();\n    cout << s.top();\n    return 0;\n}\n",
    "language": "cpp",
    "cases": [
      [
        "",
        "8"
      ]
    ]
  },
  {
    "id": "cpp-queue",
    "title": "队列 queue",
    "word": "queue",
    "q": "3、8、5 依次排队，谁先离开？",
    "right": "3",
    "wrong": "5",
    "anchor": "q.front",
    "why": "队列先进先出。从队尾加入，用 front 读队首，pop 删除队首。",
    "task": "在输出前执行 q.pop()，看看轮到谁。",
    "code": "#include <iostream>\nusing namespace std;\n#include <queue>\n\nint main(void) {\n    queue<int> q;\n    for (int x : {3, 8, 5}) q.push(x);\n    cout << q.front();\n    return 0;\n}\n",
    "language": "cpp",
    "cases": [
      [
        "",
        "3"
      ]
    ]
  },
  {
    "id": "cpp-priority",
    "title": "优先队列",
    "word": "priority_queue",
    "q": "把 3、8、5 交给默认优先队列，谁先出来？",
    "right": "8",
    "wrong": "3",
    "anchor": "priority_queue<int>",
    "why": "默认大根堆每次让最大的元素排在最前面，和插入顺序无关。",
    "task": "加上 q.pop() 再看堆顶。",
    "code": "#include <iostream>\nusing namespace std;\n#include <queue>\n\nint main(void) {\n    priority_queue<int> q;\n    for (int x : {3, 8, 5}) q.push(x);\n    cout << q.top();\n    return 0;\n}\n",
    "language": "cpp",
    "cases": [
      [
        "",
        "8"
      ]
    ]
  },
  {
    "id": "cpp-sort",
    "title": "排序与自定义规则",
    "word": "sort",
    "q": "让大的数字排在前面，2、9、4 中谁排第一？",
    "right": "9",
    "wrong": "2",
    "anchor": "return a > b",
    "why": "比较函数返回真，表示 a 应排在 b 前面。相等时必须返回假。",
    "task": "把 > 换成 <，看看顺序如何变化。",
    "code": "#include <iostream>\nusing namespace std;\n#include <vector>\n#include <algorithm>\n\nint main(void) {\n    vector<int> v = {2, 9, 4};\n    sort(v.begin(), v.end(), [](int a, int b) {\n        return a > b;\n    });\n    for (int x : v) cout << x << ' ';\n    return 0;\n}\n",
    "language": "cpp",
    "cases": [
      [
        "",
        "9 4 2"
      ]
    ]
  },
  {
    "id": "ds-list",
    "title": "顺序表插入",
    "word": "for",
    "q": "把 2 插进 1 和 3 之间，先移动 3 还是 4？",
    "right": "4",
    "wrong": "3",
    "anchor": "a[i] = a[i - 1]",
    "why": "从尾部向后挪，尚未移动的值就不会被覆盖。",
    "task": "把插入位置 pos 改成 0，观察第一个元素。",
    "code": "#include <stdio.h>\n\n\nint main(void) {\n    int a[4] = {1, 3, 4};\n    int pos = 1;\n    for (int i = 3; i > pos; --i) a[i] = a[i - 1];\n    a[pos] = 2;\n    for (int i = 0; i < 4; ++i) printf(\"%d \", a[i]);\n    return 0;\n}\n",
    "language": "c",
    "cases": [
      [
        "",
        "1 2 3 4"
      ]
    ]
  },
  {
    "id": "ds-reverse",
    "title": "单链表反转",
    "word": "struct",
    "q": "把 1 → 2 → 3 反转后，头结点的值是多少？",
    "right": "3",
    "wrong": "1",
    "anchor": "cur->next = prev",
    "why": "先保存后继，再改变箭头方向。prev 代表已经反转的部分。",
    "task": "让 cur 从 b 开始，再看剩下的链表。",
    "code": "#include <stdio.h>\ntypedef struct Node { int x; struct Node *next; } Node;\n\nint main(void) {\n    Node c = {3, NULL}, b = {2, &c}, a = {1, &b};\n    Node *prev = NULL, *cur = &a;\n    while (cur) {\n        Node *next = cur->next;\n        cur->next = prev;\n        prev = cur;\n        cur = next;\n    }\n    for (Node *p = prev; p; p = p->next) printf(\"%d \", p->x);\n    return 0;\n}\n",
    "language": "c",
    "cases": [
      [
        "",
        "3 2 1"
      ]
    ]
  },
  {
    "id": "ds-merge-list",
    "title": "合并有序链表",
    "word": "typedef",
    "q": "合并 1 → 4 与 2 → 3，第二个值是多少？",
    "right": "2",
    "wrong": "4",
    "anchor": "tail->next =",
    "why": "每次把较小的头结点接到尾部。某条链为空后，直接接上另一条链。",
    "task": "把 4 改成 2，看看相同的值能否保留。",
    "code": "#include <stdio.h>\ntypedef struct Node { int x; struct Node *next; } Node;\n\nint main(void) {\n    Node d = {4, NULL}, c = {3, NULL};\n    Node a = {1, &d}, b = {2, &c}, head = {0, NULL};\n    Node *x = &a, *y = &b, *tail = &head;\n    while (x && y) {\n        if (x->x <= y->x) { tail->next = x; x = x->next; }\n        else { tail->next = y; y = y->next; }\n        tail = tail->next;\n    }\n    tail->next = x ? x : y;\n    for (Node *p = head.next; p; p = p->next) printf(\"%d \", p->x);\n    return 0;\n}\n",
    "language": "c",
    "cases": [
      [
        "",
        "1 2 3 4"
      ]
    ]
  },
  {
    "id": "ds-brackets",
    "title": "栈与括号匹配",
    "word": "stack",
    "q": "([)] 中，遇到第一个右圆括号时栈顶是什么？",
    "right": "[",
    "wrong": "(",
    "anchor": "s.top()",
    "why": "右括号只能和最近的左括号配对。每次先检查栈是否为空，最后也要检查。",
    "task": "试试 ([)] 和 (()，分别在哪一步失败？",
    "code": "#include <iostream>\nusing namespace std;\n#include <stack>\n#include <string>\n\nint main(void) {\n    string text;\n    cin >> text;\n    stack<char> s;\n    for (char ch : text) {\n        if (ch == '(' || ch == '[') s.push(ch);\n        else {\n            if (s.empty() || !((ch == ')' && s.top() == '(') ||\n                                (ch == ']' && s.top() == '['))) {\n                cout << \"NO\";\n                return 0;\n            }\n            s.pop();\n        }\n    }\n    cout << (s.empty() ? \"YES\" : \"NO\");\n    return 0;\n}\n",
    "language": "cpp",
    "cases": [
      [
        "([])",
        "YES"
      ],
      [
        "([)]",
        "NO"
      ]
    ]
  },
  {
    "id": "ds-tree",
    "title": "二叉树递归遍历",
    "word": "void",
    "q": "根 1 左边是 2，右边是 3。先序遍历先访问谁？",
    "right": "1",
    "wrong": "2",
    "anchor": "visit(t->left)",
    "why": "先序按根、左、右访问。每次递归只处理一棵子树，空指针直接返回。",
    "task": "将输出移到两次递归之间，改成中序遍历。",
    "code": "#include <stdio.h>\ntypedef struct Tree { int x; struct Tree *left, *right; } Tree;\nvoid visit(Tree *t) {\n    if (!t) return;\n    printf(\"%d \", t->x);\n    visit(t->left);\n    visit(t->right);\n}\n\nint main(void) {\n    Tree d = {4, NULL, NULL}, b = {2, &d, NULL};\n    Tree c = {3, NULL, NULL}, root = {1, &b, &c};\n    visit(&root);\n    return 0;\n}\n",
    "language": "c",
    "cases": [
      [
        "",
        "1 2 4 3"
      ]
    ]
  }
] as const;