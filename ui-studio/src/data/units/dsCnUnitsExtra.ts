// Extra 408 DS (7 units) & CN (5 units) C11/C++17 Teaching Units
// 12 units x 5 exercises = 60 real GCC/G++ compiled exercises
import type { UnitSpec } from "./coUnits";

export const DS_STAGE_EXTRA = "第七阶 · 408 数据结构进阶" as const;
export const CN_STAGE = "第八阶 · 计算机网络协议实操" as const;

export const DS_CN_UNITS_EXTRA: UnitSpec[] = [
  // ==================== DS-U01: 特殊矩阵压缩与稀疏三元组 ====================
  {
    id: "ds-u01",
    subject: "DS",
    folder: DS_STAGE_EXTRA,
    language: "c",
    knowledgeId: "ds.array.matrix",
    items: [
      {
        title: "对称矩阵下三角行优先压缩寻址",
        question: "5×5 对称矩阵按行优先将下三角存入 0 起始数组，A[2][4]（1 起始）的一维下标 k 是多少？",
        right: "7",
        wrong: "2",
        anchor: "if (i < j) { int t = i; i = j; j = t; }",
        why: "对称矩阵只需存下三角（i >= j）；遇到上三角元素 i < j 时先交换行列，再代入 k = i*(i-1)/2 + j - 1。",
        task: "对比输入 5 2 4 1000 4 与 5 4 2 1000 4，验证对称位置映射到同一存储地址。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n, i, j, base, sz;
    if (scanf("%d%d%d%d%d", &n, &i, &j, &base, &sz) != 5) return 1;
    if (i < 1 || i > n || j < 1 || j > n) return 1;
    if (i < j) { int t = i; i = j; j = t; }
    int k = i * (i - 1) / 2 + (j - 1);
    int addr = base + k * sz;
    printf("%d %d", k, addr);
    return 0;
}
`,
        cases: [
          ["5 2 4 1000 4", "7 1028"],
          ["5 4 2 1000 4", "7 1028"],
          ["5 5 5 2000 8", "14 2112"],
        ],
      },
      {
        title: "上三角矩阵行优先压缩与常量区映射",
        question: "4×4 上三角矩阵按行优先压缩（0 起始），元素 A[2][3] 的下标 k 是多少？",
        right: "5",
        wrong: "6",
        anchor: "k = (i - 1) * (2 * n - i + 2) / 2 + (j - i);",
        why: "上三角第 1..i-1 行共 (i-1)*(2n-i+2)/2 个元素，第 i 行偏移为 j-i；下三角（i>j）全部共享末尾常量位 n*(n+1)/2。",
        task: "把输入改为 4 3 1（下三角区），观察是否统一落到常量下标 10。",
        word: "else",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n, i, j;
    if (scanf("%d%d%d", &n, &i, &j) != 3) return 1;
    if (i < 1 || i > n || j < 1 || j > n) return 1;
    int k, isConst = 0;
    if (i <= j) {
        k = (i - 1) * (2 * n - i + 2) / 2 + (j - i);
    } else {
        k = n * (n + 1) / 2;
        isConst = 1;
    }
    printf("%d %d", k, isConst);
    return 0;
}
`,
        cases: [
          ["4 2 3", "5 0"],
          ["4 3 1", "10 1"],
          ["5 3 5", "11 0"],
        ],
      },
      {
        title: "三对角矩阵行优先正逆向坐标映射",
        question: "三对角矩阵按行优先存入 0 起始一维数组，下标 k=10 对应原矩阵第几行第几列（1 起始）？",
        right: "4 5",
        wrong: "4 4",
        anchor: "int ri = (k + 1) / 3 + 1;",
        why: "首行 2 元、其余每行 3 元，故正向 k = 2i + j - 3；逆推时先把首行补齐成 3 元，得 ri = (k+1)/3 + 1，rj = k - 2*ri + 3。",
        task: "输入 1 2 0 与 5 4 14，双向验证正向与逆推公式完全互逆。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    int i, j, k;
    if (scanf("%d%d%d", &i, &j, &k) != 3) return 1;
    int k1 = 2 * i + j - 3;
    int ri = (k + 1) / 3 + 1;
    int rj = k - 2 * ri + 3;
    printf("%d %d %d", k1, ri, rj);
    return 0;
}
`,
        cases: [
          ["3 4 10", "7 4 5"],
          ["1 2 0", "1 1 1"],
          ["5 4 14", "11 6 5"],
        ],
      },
      {
        title: "稀疏矩阵三元组普通转置与比较计数",
        question: "3×4 稀疏矩阵有 3 个非零元，普通按列扫描转置共进行多少次列号比较？",
        right: "12",
        wrong: "3",
        anchor: "for (int c = 1; c <= n; c++)",
        why: "普通转置外层枚举原矩阵第 1..n 列，内层扫描全部 t 个三元组，时间复杂度 O(n*t)，适合非零元极少且列数小的场景。",
        task: "观察输出的三元组顺序，确认转置结果已按新行号（原列号）升序排列。",
        word: "for",
        code: String.raw`#include <stdio.h>

typedef struct { int r, c, v; } Triple;

int main(void) {
    int m, n, t;
    if (scanf("%d%d%d", &m, &n, &t) != 3 || t > 64) return 1;
    Triple a[64], b[64];
    for (int i = 0; i < t; i++) {
        if (scanf("%d%d%d", &a[i].r, &a[i].c, &a[i].v) != 3) return 1;
    }
    int comps = 0, q = 0;
    for (int c = 1; c <= n; c++) {
        for (int i = 0; i < t; i++) {
            comps++;
            if (a[i].c == c) {
                b[q].r = a[i].c;
                b[q].c = a[i].r;
                b[q].v = a[i].v;
                q++;
            }
        }
    }
    printf("%d", comps);
    for (int i = 0; i < q; i++) printf(" %d,%d,%d", b[i].r, b[i].c, b[i].v);
    return 0;
}
`,
        cases: [
          ["3 4 3 1 2 5 2 4 8 3 2 9", "12 2,1,5 2,3,9 4,2,8"],
          ["2 3 2 1 3 7 2 1 4", "6 1,2,4 3,1,7"],
          ["4 2 3 1 2 1 3 1 2 4 2 3", "6 1,3,2 2,1,1 2,4,3"],
        ],
      },
      {
        title: "稀疏矩阵快速转置（num 与 cpot 定位）",
        question: "4 列稀疏矩阵各列非零元数为 1,2,0,1，0 起始的 cpot[4] 初值是多少？",
        right: "3",
        wrong: "4",
        anchor: "cpot[c] = cpot[c - 1] + num[c - 1];",
        why: "先统计每列非零元数 num[c]，再前缀和求首位置 cpot[c]=cpot[c-1]+num[c-1]，随后一次遍历直接就位，复杂度降至 O(n+t)。",
        task: "把非零元集中到第 2 列，验证空列的 cpot 与下一列相等但不会被写入。",
        word: "struct",
        code: String.raw`#include <stdio.h>

struct Triple { int r, c, v; };

int main(void) {
    int m, n, t;
    if (scanf("%d%d%d", &m, &n, &t) != 3 || n > 64 || t > 64) return 1;
    struct Triple a[64], b[64];
    int num[65] = {0}, cpot[65] = {0}, initCpot[65] = {0};
    for (int i = 0; i < t; i++) {
        if (scanf("%d%d%d", &a[i].r, &a[i].c, &a[i].v) != 3) return 1;
        num[a[i].c]++;
    }
    cpot[1] = 0;
    for (int c = 2; c <= n; c++) {
        cpot[c] = cpot[c - 1] + num[c - 1];
    }
    for (int c = 1; c <= n; c++) initCpot[c] = cpot[c];
    for (int i = 0; i < t; i++) {
        int pos = cpot[a[i].c]++;
        b[pos].r = a[i].c;
        b[pos].c = a[i].r;
        b[pos].v = a[i].v;
    }
    for (int c = 1; c <= n; c++) printf("%s%d", c == 1 ? "" : " ", initCpot[c]);
    printf(" |");
    for (int i = 0; i < t; i++) printf(" %d,%d,%d", b[i].r, b[i].c, b[i].v);
    return 0;
}
`,
        cases: [
          ["3 4 4 1 2 5 1 4 7 2 2 9 3 1 6", "0 1 3 3 | 1,3,6 2,1,5 2,2,9 4,1,7"],
          ["3 3 3 1 3 8 2 1 4 3 3 2", "0 1 1 | 1,2,4 3,1,8 3,3,2"],
          ["2 4 2 1 2 5 2 2 9", "0 0 2 2 | 2,1,5 2,2,9"],
        ],
      },
    ],
  },

  // ==================== DS-U02: 双端队列校验与表达式求值 ====================
  {
    id: "ds-u02",
    subject: "DS",
    folder: DS_STAGE_EXTRA,
    language: "cpp",
    knowledgeId: "ds.stack.deque_postfix",
    items: [
      {
        title: "合法出栈序列模拟与最大栈深统计",
        question: "按 1 2 3 4 5 依次入栈，出栈序列 3 2 5 4 1 是否合法，最大栈深为几？",
        right: "1 3",
        wrong: "0 0",
        anchor: "while (!st.empty() && st.top() == target[idx])",
        why: "按顺序压栈并在栈顶恰好等于目标元素时持续弹栈；若最终所有元素均匹配弹出则合法，否则存在大-小-中禁忌模式。",
        task: "将输入改为 5 4 3 5 1 2，验证 5 之后不能先出 1 再出 2。",
        word: "stack",
        code: String.raw`#include <iostream>
#include <stack>
#include <vector>
using namespace std;

int main() {
    int n;
    if (!(cin >> n) || n < 1) return 1;
    vector<int> target(n);
    for (int i = 0; i < n; i++) cin >> target[i];
    stack<int> st;
    int idx = 0, maxDepth = 0;
    for (int x = 1; x <= n; x++) {
        st.push(x);
        if ((int)st.size() > maxDepth) maxDepth = (int)st.size();
        while (!st.empty() && st.top() == target[idx]) {
            st.pop();
            idx++;
        }
    }
    if (idx == n) cout << 1 << " " << maxDepth;
    else cout << 0 << " " << 0;
    return 0;
}
`,
        cases: [
          ["5 3 2 5 4 1", "1 3"],
          ["5 4 3 5 1 2", "0 0"],
          ["4 1 2 3 4", "1 1"],
        ],
      },
      {
        title: "输入受限与输出受限双端队列合法性判定",
        question: "按 1 2 3 4 进入双端队列，序列 4 1 3 2 在输入受限与输出受限下分别是否合法（1/0）？",
        right: "1 0",
        wrong: "1 1",
        anchor: "if (!dq.empty() && dq.back() == want)",
        why: "输入受限（尾进两端出）可直接贪心匹配队首/队尾；输出受限（两端进首出）经时间反演对偶于“逆序首进、按 n..1 两端出”。",
        task: "依次测试 4 1 3 2、4 2 1 3 与 4 2 3 1，区分两类受限双端队列的能力边界。",
        word: "while",
        code: String.raw`#include <deque>
#include <iostream>
#include <vector>
using namespace std;

bool checkInputRestricted(const vector<int>& seq) {
    int n = (int)seq.size(), cur = 1;
    deque<int> dq;
    for (int want : seq) {
        while (cur <= n && (dq.empty() || (dq.front() != want && dq.back() != want))) {
            dq.push_back(cur++);
        }
        if (!dq.empty() && dq.front() == want) dq.pop_front();
        else if (!dq.empty() && dq.back() == want) dq.pop_back();
        else return false;
    }
    return true;
}

bool checkOutputRestricted(const vector<int>& seq) {
    int n = (int)seq.size(), pos = n - 1;
    deque<int> dq;
    for (int want = n; want >= 1; want--) {
        while (pos >= 0 && (dq.empty() || (dq.front() != want && dq.back() != want))) {
            dq.push_front(seq[pos--]);
        }
        if (!dq.empty() && dq.front() == want) dq.pop_front();
        else if (!dq.empty() && dq.back() == want) dq.pop_back();
        else return false;
    }
    return true;
}

int main() {
    int n;
    if (!(cin >> n) || n < 1) return 1;
    vector<int> seq(n);
    for (int i = 0; i < n; i++) cin >> seq[i];
    cout << (checkInputRestricted(seq) ? 1 : 0) << " "
         << (checkOutputRestricted(seq) ? 1 : 0);
    return 0;
}
`,
        cases: [
          ["4 4 1 3 2", "1 0"],
          ["4 4 2 1 3", "0 1"],
          ["4 4 2 3 1", "0 0"],
        ],
      },
      {
        title: "中缀表达式转后缀表达式（逆波兰式）",
        question: "中缀表达式 a+b*(c-d)-e/f 转为后缀表达式的结果是什么？",
        right: "abcd-*+ef/-",
        wrong: "ab+cd-*ef/-",
        anchor: "while (!op.empty() && prec(op.top()) >= prec(ch))",
        why: "操作数直接输出；遇左括号入栈，遇右括号弹至左括号；遇二元运算符先弹出栈中所有优先级大于等于当前符号的运算符（左结合原则）。",
        task: "测试 a-b-c*d，确认同级减号必须先弹栈以满足左结合。",
        word: "string",
        code: String.raw`#include <cctype>
#include <iostream>
#include <stack>
#include <string>
using namespace std;

int prec(char c) {
    if (c == '+' || c == '-') return 1;
    if (c == '*' || c == '/') return 2;
    return 0;
}

int main() {
    string s, out;
    if (!(cin >> s)) return 1;
    stack<char> op;
    for (char ch : s) {
        if (isalnum((unsigned char)ch)) {
            out.push_back(ch);
        } else if (ch == '(') {
            op.push(ch);
        } else if (ch == ')') {
            while (!op.empty() && op.top() != '(') {
                out.push_back(op.top());
                op.pop();
            }
            if (!op.empty()) op.pop();
        } else {
            while (!op.empty() && prec(op.top()) >= prec(ch)) {
                out.push_back(op.top());
                op.pop();
            }
            op.push(ch);
        }
    }
    while (!op.empty()) {
        out.push_back(op.top());
        op.pop();
    }
    cout << out;
    return 0;
}
`,
        cases: [
          ["a+b*(c-d)-e/f", "abcd-*+ef/-"],
          ["(a+b)*c-d/e", "ab+c*de/-"],
          ["a-b-c*d", "ab-cd*-"],
        ],
      },
      {
        title: "后缀表达式栈求值与最大栈深度",
        question: "后缀表达式 8 2 3 + * 10 - 的计算结果与最大操作数栈深度分别是多少？",
        right: "30 3",
        wrong: "16 2",
        anchor: "int b = st.top(); st.pop();",
        why: "扫描后缀表达式遇操作数压栈，遇运算符连续弹出两个操作数；先弹出的是右操作数 b，后弹出的是左操作数 a（减法与除法顺序不可颠倒）。",
        task: "把输入改为 5 15 3 / 2 -，检查除法与减法左右操作数顺序。",
        word: "cin",
        code: String.raw`#include <iostream>
#include <stack>
#include <string>
using namespace std;

int main() {
    int n;
    if (!(cin >> n) || n < 1) return 1;
    stack<int> st;
    int maxDepth = 0;
    for (int i = 0; i < n; i++) {
        string tok;
        cin >> tok;
        if (tok == "+" || tok == "-" || tok == "*" || tok == "/") {
            int b = st.top(); st.pop();
            int a = st.top(); st.pop();
            if (tok == "+") st.push(a + b);
            else if (tok == "-") st.push(a - b);
            else if (tok == "*") st.push(a * b);
            else st.push(a / b);
        } else {
            st.push(stoi(tok));
            if ((int)st.size() > maxDepth) maxDepth = (int)st.size();
        }
    }
    cout << st.top() << " " << maxDepth;
    return 0;
}
`,
        cases: [
          ["7 8 2 3 + * 10 -", "30 3"],
          ["5 15 3 / 2 -", "3 2"],
          ["7 9 3 1 - 3 * +", "15 3"],
        ],
      },
      {
        title: "中缀表达式双栈一遍求值（操作数栈+运算符栈）",
        question: "中缀表达式 3+(8-2)*5/3 的整数求值结果与执行运算次数分别是多少？",
        right: "13 4",
        wrong: "15 4",
        anchor: "while (!ops.empty() && ops.top() != '(' && prec(ops.top()) >= prec(s[i]))",
        why: "双栈法无需先生成后缀串：每当新运算符优先级不高于栈顶运算符或遇右括号，立即弹栈顶符号和两个操作数完成一步归约。",
        task: "输入 20-3*4-2，追踪同级减法自左向右归约如何避免算成 20-(12-2)。",
        word: "cout",
        code: String.raw`#include <cctype>
#include <iostream>
#include <stack>
#include <string>
using namespace std;

int prec(char c) {
    if (c == '+' || c == '-') return 1;
    if (c == '*' || c == '/') return 2;
    return 0;
}

void apply(stack<int>& nums, stack<char>& ops, int& cnt) {
    int b = nums.top(); nums.pop();
    int a = nums.top(); nums.pop();
    char op = ops.top(); ops.pop();
    if (op == '+') nums.push(a + b);
    else if (op == '-') nums.push(a - b);
    else if (op == '*') nums.push(a * b);
    else nums.push(a / b);
    cnt++;
}

int main() {
    string s;
    if (!(cin >> s)) return 1;
    stack<int> nums;
    stack<char> ops;
    int cnt = 0;
    for (size_t i = 0; i < s.size(); i++) {
        if (isdigit((unsigned char)s[i])) {
            int val = 0;
            while (i < s.size() && isdigit((unsigned char)s[i])) {
                val = val * 10 + (s[i] - '0');
                i++;
            }
            i--;
            nums.push(val);
        } else if (s[i] == '(') {
            ops.push('(');
        } else if (s[i] == ')') {
            while (!ops.empty() && ops.top() != '(') apply(nums, ops, cnt);
            if (!ops.empty()) ops.pop();
        } else {
            while (!ops.empty() && ops.top() != '(' && prec(ops.top()) >= prec(s[i])) {
                apply(nums, ops, cnt);
            }
            ops.push(s[i]);
        }
    }
    while (!ops.empty()) apply(nums, ops, cnt);
    cout << nums.top() << " " << cnt;
    return 0;
}
`,
        cases: [
          ["3+(8-2)*5/3", "13 4"],
          ["(12-4)*(6+2)/4", "16 4"],
          ["20-3*4-2", "6 3"],
        ],
      },
    ],
  },

  // ==================== DS-U03: 树与森林的孩子兄弟转换 ====================
  {
    id: "ds-u03",
    subject: "DS",
    folder: DS_STAGE_EXTRA,
    language: "c",
    knowledgeId: "ds.tree.forest_binary",
    items: [
      {
        title: "一般树孩子兄弟表示法与空指针规律",
        question: "父数组为 0 1 1 1 2 2 的 6 结点树转为孩子兄弟二叉树后，左指针为空的结点有几个？",
        right: "4",
        wrong: "3",
        anchor: "if (lch[p] == 0) lch[p] = i;",
        why: "孩子兄弟法中左指针指向长子、右指针指向右兄弟；因此“左指针为空”等价于“原树无孩子（即原树叶结点）”，且左右空指针总和恒为 n+1。",
        task: "将树改成链状（0 1 2 3 4）或星状（0 1 1 1 1），验证 nullLeft + nullRight 始终等于 n+1。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n, par[65], lch[65] = {0}, rch[65] = {0}, last[65] = {0};
    if (scanf("%d", &n) != 1 || n < 1 || n > 64) return 1;
    for (int i = 1; i <= n; i++) {
        if (scanf("%d", &par[i]) != 1) return 1;
        int p = par[i];
        if (p != 0) {
            if (lch[p] == 0) lch[p] = i;
            else rch[last[p]] = i;
            last[p] = i;
        }
    }
    int nullL = 0, nullR = 0;
    for (int i = 1; i <= n; i++) {
        if (lch[i] == 0) nullL++;
        if (rch[i] == 0) nullR++;
    }
    printf("%d %d", nullL, nullR);
    return 0;
}
`,
        cases: [
          ["6 0 1 1 1 2 2", "4 3"],
          ["5 0 1 2 3 4", "1 5"],
          ["5 0 1 1 1 1", "4 2"],
        ],
      },
      {
        title: "森林转二叉树：树棵数、叶数与右空链数",
        question: "3 棵树组成的森林（7 结点、4 叶结点）转为二叉树后，右指针为空的结点有几个？",
        right: "4",
        wrong: "3",
        anchor: "if (lastRoot != 0) rch[lastRoot] = i;",
        why: "森林各树根用右链相连；二叉树中左空指针数 = 森林叶结点数，右空指针数 = 森林非叶结点数 + 1（每个非叶结点的最右孩子 + 最后一棵树根）。",
        task: "输入 5 0 0 0 1 1（3 棵树含 2 个单结点树），确认右空指针数为 1+1=2。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n, lch[65] = {0}, rch[65] = {0}, last[65] = {0};
    if (scanf("%d", &n) != 1 || n < 1 || n > 64) return 1;
    int trees = 0, lastRoot = 0;
    for (int i = 1; i <= n; i++) {
        int p;
        if (scanf("%d", &p) != 1) return 1;
        if (p == 0) {
            trees++;
            if (lastRoot != 0) rch[lastRoot] = i;
            lastRoot = i;
        } else {
            if (lch[p] == 0) lch[p] = i;
            else rch[last[p]] = i;
            last[p] = i;
        }
    }
    int leaves = 0, nullR = 0;
    for (int i = 1; i <= n; i++) {
        if (lch[i] == 0) leaves++;
        if (rch[i] == 0) nullR++;
    }
    printf("%d %d %d", trees, leaves, nullR);
    return 0;
}
`,
        cases: [
          ["7 0 1 1 0 4 0 6", "3 4 4"],
          ["5 0 0 0 1 1", "3 4 2"],
          ["6 0 1 2 0 4 5", "2 2 5"],
        ],
      },
      {
        title: "森林遍历与对应二叉树先/中序遍历等价性",
        question: "两棵树 1→{2,3} 与 4→{5,6} 组成的森林，转为二叉树后的中序遍历序列是什么？",
        right: "2 3 1 5 6 4",
        wrong: "2 1 3 5 4 6",
        anchor: "inorder(lch[u]);",
        why: "森林先序遍历 = 对应二叉树先序遍历；森林中序遍历（依次对每棵树做后根遍历）= 对应二叉树中序遍历！注意不是二叉树后序。",
        task: "输入单棵树 5 0 1 1 2 2，验证二叉树中序 4 5 2 3 1 恰好是原树的后根遍历。",
        word: "void",
        code: String.raw`#include <stdio.h>

int lch[65], rch[65], firstOut;

void preorder(int u) {
    if (!u) return;
    if (!firstOut) putchar(' ');
    firstOut = 0;
    printf("%d", u);
    preorder(lch[u]);
    preorder(rch[u]);
}

void inorder(int u) {
    if (!u) return;
    inorder(lch[u]);
    if (!firstOut) putchar(' ');
    firstOut = 0;
    printf("%d", u);
    inorder(rch[u]);
}

int main(void) {
    int n, last[65] = {0}, root = 0, lastRoot = 0;
    if (scanf("%d", &n) != 1 || n < 1 || n > 64) return 1;
    for (int i = 1; i <= n; i++) {
        int p;
        if (scanf("%d", &p) != 1) return 1;
        if (p == 0) {
            if (!root) root = i;
            else rch[lastRoot] = i;
            lastRoot = i;
        } else {
            if (!lch[p]) lch[p] = i;
            else rch[last[p]] = i;
            last[p] = i;
        }
    }
    firstOut = 1;
    preorder(root);
    printf(" | ");
    firstOut = 1;
    inorder(root);
    return 0;
}
`,
        cases: [
          ["6 0 1 1 0 4 4", "1 2 3 4 5 6 | 2 3 1 5 6 4"],
          ["5 0 1 1 2 2", "1 2 4 5 3 | 4 5 2 3 1"],
          ["4 0 0 2 0", "1 2 3 4 | 1 3 2 4"],
        ],
      },
      {
        title: "森林高度与转换后二叉树高度对比",
        question: "1 个根带 5 个叶结点的树（原高度 2），转为孩子兄弟二叉树后高度变为多少？",
        right: "6",
        wrong: "2",
        anchor: "return 1 + (hl > hr ? hl : hr);",
        why: "同一层的兄弟在二叉树中会沿右指针串成斜链，导致二叉树高度往往显著大于原森林高度（星型树高 2 变 6）。",
        task: "对比输入 6 0 1 2 3 4 5（链状树），观察何时转换前后高度恰好相等。",
        word: "return",
        code: String.raw`#include <stdio.h>

int lch[65], rch[65], dep[65];

int binHeight(int u) {
    if (!u) return 0;
    int hl = binHeight(lch[u]);
    int hr = binHeight(rch[u]);
    return 1 + (hl > hr ? hl : hr);
}

int main(void) {
    int n, last[65] = {0}, root = 0, lastRoot = 0, forestH = 0;
    if (scanf("%d", &n) != 1 || n < 1 || n > 64) return 1;
    for (int i = 1; i <= n; i++) {
        int p;
        if (scanf("%d", &p) != 1) return 1;
        dep[i] = p == 0 ? 1 : dep[p] + 1;
        if (dep[i] > forestH) forestH = dep[i];
        if (p == 0) {
            if (!root) root = i;
            else rch[lastRoot] = i;
            lastRoot = i;
        } else {
            if (!lch[p]) lch[p] = i;
            else rch[last[p]] = i;
            last[p] = i;
        }
    }
    printf("%d %d", forestH, binHeight(root));
    return 0;
}
`,
        cases: [
          ["6 0 1 1 1 1 1", "2 6"],
          ["6 0 1 2 3 4 5", "6 6"],
          ["7 0 1 1 0 4 4 0", "2 4"],
        ],
      },
      {
        title: "按各度结点数求树/森林叶结点总数",
        question: "一棵度为 4 的树中，度为 1,2,3,4 的结点分别有 2,1,3,1 个，叶结点有多少个？",
        right: "11",
        wrong: "10",
        anchor: "n0 += (i - 1) * cnt;",
        why: "k 棵树的森林满足边数 E = N - k = Σ(i * n_i)，消去总结点数 N 即得通用公式：n0 = k + Σ((i - 1) * n_i)，度为 1 的结点不影响叶数。",
        task: "将森林棵数 k 从 1 改为 3（输入 3 3 2 2 1），验证每多一棵树叶结点基数加 1。",
        word: "printf",
        code: String.raw`#include <stdio.h>

int main(void) {
    int k, d;
    if (scanf("%d%d", &k, &d) != 2 || k < 1 || d < 0) return 1;
    int n0 = k, nonLeaf = 0;
    for (int i = 1; i <= d; i++) {
        int cnt;
        if (scanf("%d", &cnt) != 1) return 1;
        nonLeaf += cnt;
        n0 += (i - 1) * cnt;
    }
    printf("%d %d", n0, n0 + nonLeaf);
    return 0;
}
`,
        cases: [
          ["1 4 2 1 3 1", "11 18"],
          ["3 3 2 2 1", "7 12"],
          ["1 2 0 5", "6 11"],
        ],
      },
    ],
  },

  // ==================== DS-U04: 红黑树性质验证与旋转构造 ====================
  {
    id: "ds-u04",
    subject: "DS",
    folder: DS_STAGE_EXTRA,
    language: "c",
    knowledgeId: "ds.tree.rbtree",
    items: [
      {
        title: "红黑树四条核心性质与黑高校验器",
        question: "5 结点红黑树（根 10 黑，左 5 黑，右 15 黑带两红子 12/20）是否合法，黑高是多少？",
        right: "1 2",
        wrong: "1 3",
        anchor: "if (lb < 0 || rb < 0 || lb != rb) return -1;",
        why: "校验顺序：左根右（BST 有序）、根叶黑（根必黑，空叶视作黑）、不红红（红结点不能有红孩子）、黑路同（任一结点左右子树黑高相等）。",
        task: "分别测试红红相邻样例与左右黑高不等样例，观察函数返回 0 -1。",
        word: "int",
        code: String.raw`#include <limits.h>
#include <stdio.h>

int key[65], col[65], lch[65], rch[65];

int verify(int u, int lo, int hi) {
    if (u == 0) return 0;
    if (key[u] <= lo || key[u] >= hi) return -1;
    if (col[u] == 1) {
        if ((lch[u] && col[lch[u]] == 1) || (rch[u] && col[rch[u]] == 1)) return -1;
    }
    int lb = verify(lch[u], lo, key[u]);
    int rb = verify(rch[u], key[u], hi);
    if (lb < 0 || rb < 0 || lb != rb) return -1;
    return lb + (col[u] == 0 ? 1 : 0);
}

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 64) return 1;
    for (int i = 1; i <= n; i++) {
        if (scanf("%d%d%d%d", &key[i], &col[i], &lch[i], &rch[i]) != 4) return 1;
    }
    int bh = (col[1] == 0) ? verify(1, INT_MIN, INT_MAX) : -1;
    if (bh >= 0) printf("1 %d", bh);
    else printf("0 -1");
    return 0;
}
`,
        cases: [
          ["5 10 0 2 3 5 0 0 0 15 0 4 5 12 1 0 0 20 1 0 0", "1 2"],
          ["3 10 0 2 0 5 1 3 0 2 1 0 0", "0 -1"],
          ["3 10 0 2 3 5 0 0 0 15 1 0 0", "0 -1"],
        ],
      },
      {
        title: "红黑树黑高与内部结点数上下界计算",
        question: "黑高 bh = 3 的红黑树，最少和最多分别有多少个内部结点？",
        right: "7 63",
        wrong: "7 31",
        anchor: "long long maxN = (1LL << (2 * bh)) - 1;",
        why: "黑高为 bh 时，全黑满树对应最少结点 2^bh - 1；红黑交替满树高度达 2*bh，对应最多内部结点 4^bh - 1。",
        task: "改输入为 bh=2 和 bh=4，记住最少 2^bh-1 与最大树高 2*bh 两条 408 高频结论。",
        word: "printf",
        code: String.raw`#include <stdio.h>

int main(void) {
    int bh;
    if (scanf("%d", &bh) != 1 || bh < 1 || bh > 14) return 1;
    long long minN = (1LL << bh) - 1;
    long long maxN = (1LL << (2 * bh)) - 1;
    int maxH = 2 * bh;
    printf("%lld %lld %d", minN, maxN, maxH);
    return 0;
}
`,
        cases: [
          ["3", "7 63 6"],
          ["2", "3 15 4"],
          ["4", "15 255 8"],
        ],
      },
      {
        title: "左旋与右旋指针重连及中序不变性验证",
        question: "对根 10（左 5、右 20；20 的左 15、右 30）左旋后，先序遍历是什么？",
        right: "20 10 5 15 30",
        wrong: "20 15 10 5 30",
        anchor: "rch[r] = lch[y]; lch[y] = r;",
        why: "左旋以右子 y 为新根，把 y 原左子树过继为旧根 r 的右子树；右旋对称。旋转改变树高但严格保持中序遍历有序。",
        task: "把模式参数从 0（左旋）改为 1（右旋），确认先序变化而中序序列始终一致。",
        word: "struct",
        code: String.raw`#include <stdio.h>

struct Node { int key, l, r; };
struct Node tr[65];
int firstOut;

void pre(int u) {
    if (!u) return;
    if (!firstOut) putchar(' ');
    firstOut = 0;
    printf("%d", tr[u].key);
    pre(tr[u].l);
    pre(tr[u].r);
}

void ino(int u) {
    if (!u) return;
    ino(tr[u].l);
    if (!firstOut) putchar(' ');
    firstOut = 0;
    printf("%d", tr[u].key);
    ino(tr[u].r);
}

int main(void) {
    int n, op;
    if (scanf("%d%d", &n, &op) != 2 || n < 2 || n > 64) return 1;
    for (int i = 1; i <= n; i++) {
        if (scanf("%d%d%d", &tr[i].key, &tr[i].l, &tr[i].r) != 3) return 1;
    }
    int r = 1, y;
    int lch[65], rch[65];
    for (int i = 1; i <= n; i++) { lch[i] = tr[i].l; rch[i] = tr[i].r; }
    if (op == 0) {
        y = rch[r];
        rch[r] = lch[y]; lch[y] = r;
    } else {
        y = lch[r];
        lch[r] = rch[y]; rch[y] = r;
    }
    for (int i = 1; i <= n; i++) { tr[i].l = lch[i]; tr[i].r = rch[i]; }
    printf("%d | ", tr[y].key);
    firstOut = 1; pre(y);
    printf(" | ");
    firstOut = 1; ino(y);
    return 0;
}
`,
        cases: [
          ["5 0 10 2 3 5 0 0 20 4 5 15 0 0 30 0 0", "20 | 20 10 5 15 30 | 5 10 15 20 30"],
          ["5 1 20 2 3 10 4 5 30 0 0 5 0 0 15 0 0", "10 | 10 5 20 15 30 | 5 10 15 20 30"],
          ["2 0 10 0 2 20 0 0", "20 | 20 10 | 10 20"],
        ],
      },
      {
        title: "红黑树插入冲突修复：红叔变色 vs 黑叔旋转",
        question: "红黑树插入红结点引发红红冲突，若叔为黑且呈 LR 型，需几次旋转、谁成新子树根？",
        right: "LR z 2",
        wrong: "LR p 1",
        anchor: "if (uColor == 1) {",
        why: "红叔只需叔父爷反色（0 次旋转）并把爷视作新红结点继续向上检查；黑叔按 LL/RR 单旋（父 p 升根染黑）或 LR/RL 双旋（子 z 升根染黑）。",
        task: "依次输入 1 0 1（红叔）、0 0 0（LL）、0 0 1（LR），熟记插入修复口诀。",
        word: "else",
        code: String.raw`#include <stdio.h>

int main(void) {
    int uColor, pSide, zSide;
    if (scanf("%d%d%d", &uColor, &pSide, &zSide) != 3) return 1;
    if (uColor == 1) {
        printf("RECOLOR g 0");
    } else if (pSide == 0 && zSide == 0) {
        printf("LL p 1");
    } else if (pSide == 1 && zSide == 1) {
        printf("RR p 1");
    } else if (pSide == 0 && zSide == 1) {
        printf("LR z 2");
    } else {
        printf("RL z 2");
    }
    return 0;
}
`,
        cases: [
          ["0 0 1", "LR z 2"],
          ["1 0 1", "RECOLOR g 0"],
          ["0 0 0", "LL p 1"],
          ["0 1 0", "RL z 2"],
        ],
      },
      {
        title: "真实红黑树连续插入构造与旋转染色统计",
        question: "向空红黑树依次插入 10 20 30 15，最终根结点键值与整树黑高分别是多少？",
        right: "20 2",
        wrong: "20 1",
        anchor: "while (col[par[z]] == 1)",
        why: "插入 10,20,30 触发黑叔 RR 左旋（20 黑、10/30 红）；再插 15 遇红叔 30，触发叔父爷反色且根强制染黑，整树黑高由 1 增至 2。",
        task: "将输入改为 6 20 10 5 30 40 57，对比中序红黑配色与总旋转次数。",
        word: "while",
        code: String.raw`#include <stdio.h>

int key[64], col[64], lch[64], rch[64], par[64];
int root = 0, tot = 0, rots = 0;

void rotL(int x) {
    int y = rch[x];
    rch[x] = lch[y];
    if (lch[y]) par[lch[y]] = x;
    par[y] = par[x];
    if (!par[x]) root = y;
    else if (x == lch[par[x]]) lch[par[x]] = y;
    else rch[par[x]] = y;
    lch[y] = x;
    par[x] = y;
    rots++;
}

void rotR(int x) {
    int y = lch[x];
    lch[x] = rch[y];
    if (rch[y]) par[rch[y]] = x;
    par[y] = par[x];
    if (!par[x]) root = y;
    else if (x == lch[par[x]]) lch[par[x]] = y;
    else rch[par[x]] = y;
    rch[y] = x;
    par[x] = y;
    rots++;
}

void insertKey(int v) {
    int y = 0, x = root;
    while (x) {
        y = x;
        x = (v < key[x]) ? lch[x] : rch[x];
    }
    int z = ++tot;
    key[z] = v; col[z] = 1; lch[z] = rch[z] = 0; par[z] = y;
    if (!y) root = z;
    else if (v < key[y]) lch[y] = z;
    else rch[y] = z;
    while (col[par[z]] == 1) {
        int p = par[z], g = par[p];
        if (p == lch[g]) {
            int u = rch[g];
            if (col[u] == 1) {
                col[p] = col[u] = 0; col[g] = 1; z = g;
            } else {
                if (z == rch[p]) { z = p; rotL(z); p = par[z]; g = par[p]; }
                col[p] = 0; col[g] = 1; rotR(g);
            }
        } else {
            int u = lch[g];
            if (col[u] == 1) {
                col[p] = col[u] = 0; col[g] = 1; z = g;
            } else {
                if (z == lch[p]) { z = p; rotR(z); p = par[z]; g = par[p]; }
                col[p] = 0; col[g] = 1; rotL(g);
            }
        }
    }
    col[root] = 0;
}

int blackHeight(int u) {
    int bh = 0;
    while (u) {
        if (col[u] == 0) bh++;
        u = lch[u];
    }
    return bh;
}

void inorder(int u, int *first) {
    if (!u) return;
    inorder(lch[u], first);
    if (!*first) putchar(' ');
    *first = 0;
    printf("%d%c", key[u], col[u] ? 'R' : 'B');
    inorder(rch[u], first);
}

int main(void) {
    int n, v;
    if (scanf("%d", &n) != 1 || n < 1 || n > 60) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &v) != 1) return 1;
        insertKey(v);
    }
    printf("%d %d %d | ", key[root], blackHeight(root), rots);
    int first = 1;
    inorder(root, &first);
    return 0;
}
`,
        cases: [
          ["4 10 20 30 15", "20 2 1 | 10B 15R 20B 30B"],
          ["3 10 20 30", "20 1 1 | 10R 20B 30R"],
          ["6 20 10 5 30 40 57", "10 2 2 | 5B 10B 20B 30R 40B 57R"],
        ],
      },
    ],
  },

  // ==================== DS-U05: B 树性质与分裂合并 ====================
  {
    id: "ds-u05",
    subject: "DS",
    folder: DS_STAGE_EXTRA,
    language: "c",
    knowledgeId: "ds.search.btree",
    items: [
      {
        title: "m 阶 B 树结点分支与关键字上下界",
        question: "5 阶 B 树非根结点最少有几个关键字？上溢分裂时第几个（1 起始）关键字上移？",
        right: "2 3",
        wrong: "2 2",
        anchor: "int minChild = (m + 1) / 2;",
        why: "m 阶 B 树非根结点最少 ⌈m/2⌉ 棵子树、⌈m/2⌉-1 个关键字，最多 m 棵子树、m-1 个关键字；插入满 m 个关键字上溢时第 ⌈m/2⌉ 个上移。",
        task: "把阶数 m 改成 4 和 3，核对偶阶与奇阶向上取整的差异。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    int m;
    if (scanf("%d", &m) != 1 || m < 3) return 1;
    int minChild = (m + 1) / 2;
    int maxChild = m;
    int minKey = minChild - 1;
    int maxKey = m - 1;
    int splitMid = minChild;
    printf("%d %d %d %d %d", minChild, maxChild, minKey, maxKey, splitMid);
    return 0;
}
`,
        cases: [
          ["5", "3 5 2 4 3"],
          ["4", "2 4 1 3 2"],
          ["3", "2 3 1 2 2"],
        ],
      },
      {
        title: "给定高度 h 的 m 阶 B 树最少/最多关键字数",
        question: "高度为 3 的 5 阶 B 树，最少和最多分别能存放多少个关键字？",
        right: "17 124",
        wrong: "18 125",
        anchor: "long long minKeys = 2 * pMin - 1;",
        why: "关键字数 = 外部失败结点数 - 1。最少分支为 2×⌈m/2⌉^(h-1)，故最少关键字为 2×⌈m/2⌉^(h-1) - 1；最多关键字为 m^h - 1。",
        task: "输入 3 3 和 4 2，验证公式对不同阶数与高度都精确成立。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int m, h;
    if (scanf("%d%d", &m, &h) != 2 || m < 3 || h < 1) return 1;
    long long minC = (m + 1) / 2;
    long long pMin = 1, pMax = 1;
    for (int i = 1; i < h; i++) pMin *= minC;
    for (int i = 0; i < h; i++) pMax *= m;
    long long minKeys = 2 * pMin - 1;
    long long maxKeys = pMax - 1;
    printf("%lld %lld", minKeys, maxKeys);
    return 0;
}
`,
        cases: [
          ["5 3", "17 124"],
          ["3 3", "7 26"],
          ["4 2", "3 15"],
        ],
      },
      {
        title: "已知关键字数 n 反推 m 阶 B 树最小/最大高度",
        question: "含 15 个关键字的 3 阶 B 树，最小高度和最大高度分别是多少？",
        right: "3 4",
        wrong: "2 4",
        anchor: "while (2 * cap - 1 <= n)",
        why: "最小高度满足 m^h - 1 >= n；最大高度满足 2*⌈m/2⌉^(h-1) - 1 <= n。用整数循环逐步乘幂可彻底规避浮点对数误差。",
        task: "测试 5 50（最小最大高度同为 3）与 4 100，体会高阶 B 树显著压低树高的优势。",
        word: "while",
        code: String.raw`#include <stdio.h>

int main(void) {
    int m;
    long long n;
    if (scanf("%d%lld", &m, &n) != 2 || m < 3 || n < 1) return 1;
    int minH = 1;
    long long maxCap = m;
    while (maxCap - 1 < n) {
        maxCap *= m;
        minH++;
    }
    long long minC = (m + 1) / 2;
    int maxH = 1;
    long long cap = minC;
    while (2 * cap - 1 <= n) {
        cap *= minC;
        maxH++;
    }
    printf("%d %d", minH, maxH);
    return 0;
}
`,
        cases: [
          ["3 15", "3 4"],
          ["5 50", "3 3"],
          ["4 100", "4 6"],
        ],
      },
      {
        title: "B 树满结点插入上溢分裂升格模拟器",
        question: "5 阶 B 树满结点 [10, 20, 30, 40] 插入 25 触发分裂，上移到父结点的关键字是谁？",
        right: "25",
        wrong: "20",
        anchor: "int mid = (m - 1) / 2;",
        why: "满结点已有 m-1 个关键字，再有序插入 1 个后共 m 个；0 起始下标 (m-1)/2 恰为第 ⌈m/2⌉ 个元素，它升格入父，两侧分裂成两个合法新结点。",
        task: "将输入改为偶阶 4 10 20 30 15，观察左分裂结点含 1 个、右分裂结点含 2 个关键字。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int m, x, a[64];
    if (scanf("%d", &m) != 1 || m < 3 || m > 60) return 1;
    for (int i = 0; i < m - 1; i++) {
        if (scanf("%d", &a[i]) != 1) return 1;
    }
    if (scanf("%d", &x) != 1) return 1;
    int pos = m - 1;
    while (pos > 0 && a[pos - 1] > x) {
        a[pos] = a[pos - 1];
        pos--;
    }
    a[pos] = x;
    int mid = (m - 1) / 2;
    printf("%d |", a[mid]);
    for (int i = 0; i < mid; i++) printf(" %d", a[i]);
    printf(" |");
    for (int i = mid + 1; i < m; i++) printf(" %d", a[i]);
    return 0;
}
`,
        cases: [
          ["5 10 20 30 40 25", "25 | 10 20 | 30 40"],
          ["4 10 20 30 15", "15 | 10 | 20 30"],
          ["3 10 30 20", "20 | 10 | 30"],
        ],
      },
      {
        title: "B 树删除下溢判定（直接删 / 借兄弟 / 合并）",
        question: "5 阶 B 树含 2 个关键字的叶结点删去 1 个，左右兄弟均为 2 个关键字，应如何处理及合并后含几关键字？",
        right: "MERGE 4",
        wrong: "BORROW_LEFT 2",
        anchor: "else if (leftSib > minKey)",
        why: "删后若仍 >= minKey 直接结束；否则优先向关键字数严格大于 minKey 的兄弟借位（经父结点旋转）；两兄弟都不够借则与兄弟及父中 1 个分隔关键字三方合并。",
        task: "分别测试 5 2 3 2（左兄弟够借）与 5 3 2 2（无下溢），对比三种处理分支。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    int m, cur, leftSib, rightSib;
    if (scanf("%d%d%d%d", &m, &cur, &leftSib, &rightSib) != 4 || m < 3) return 1;
    int minKey = (m + 1) / 2 - 1;
    int rem = cur - 1;
    if (rem >= minKey) {
        printf("DIRECT %d", rem);
    } else if (leftSib > minKey) {
        printf("BORROW_LEFT %d", minKey);
    } else if (rightSib > minKey) {
        printf("BORROW_RIGHT %d", minKey);
    } else {
        int sib = leftSib >= 0 ? leftSib : rightSib;
        printf("MERGE %d", rem + sib + 1);
    }
    return 0;
}
`,
        cases: [
          ["5 2 2 2", "MERGE 4"],
          ["5 2 3 2", "BORROW_LEFT 2"],
          ["5 3 2 2", "DIRECT 2"],
        ],
      },
    ],
  },

  // ==================== DS-U06: 哈夫曼编码与前缀解码 ====================
  {
    id: "ds-u06",
    subject: "DS",
    folder: DS_STAGE_EXTRA,
    language: "cpp",
    knowledgeId: "ds.tree.huffman",
    items: [
      {
        title: "哈夫曼树构造与最小 WPL 计算",
        question: "叶结点权值 {2, 3, 5, 7, 11} 构造的哈夫曼树，WPL 与总结点数分别是多少？",
        right: "60 9",
        wrong: "62 9",
        anchor: "wpl += a + b;",
        why: "小根堆每次取出两个最小权值合并并放回，所有非叶结点权值之和恰好等于 WPL；因无度为 1 的结点，总结点数恒为 2n - 1。",
        task: "输入 6 5 9 12 13 16 45，验证经典教材样例 WPL=224。",
        word: "priority_queue",
        code: String.raw`#include <functional>
#include <iostream>
#include <queue>
#include <vector>
using namespace std;

int main() {
    int n;
    if (!(cin >> n) || n < 1) return 1;
    priority_queue<int, vector<int>, greater<int>> pq;
    for (int i = 0; i < n; i++) {
        int w;
        cin >> w;
        pq.push(w);
    }
    long long wpl = 0;
    while (pq.size() > 1) {
        int a = pq.top(); pq.pop();
        int b = pq.top(); pq.pop();
        wpl += a + b;
        pq.push(a + b);
    }
    cout << wpl << " " << (2 * n - 1);
    return 0;
}
`,
        cases: [
          ["5 2 3 5 7 11", "60 9"],
          ["4 1 2 4 8", "25 7"],
          ["6 5 9 12 13 16 45", "224 11"],
        ],
      },
      {
        title: "k 叉哈夫曼树补虚叶（权值 0）与最优 WPL",
        question: "权值 {2, 3, 5, 7} 构造严格三叉哈夫曼树，需补几个权为 0 的虚叶？最优 WPL 是多少？",
        right: "1 22",
        wrong: "0 27",
        anchor: "int pad = rem == 0 ? 0 : (k - 1) - rem;",
        why: "每次 k 路合并使结点数减少 k-1，须满足 (n-1) % (k-1) == 0；否则先补 (k-1) - (n-1)%(k-1) 个权为 0 的虚叶置于最底层，避免根结点未满 k 叉导致 WPL 变大。",
        task: "比较 3 4 2 3 5 7（补 1 虚叶）与 3 5 1 2 3 4 5（无需补虚叶）。",
        word: "queue",
        code: String.raw`#include <functional>
#include <iostream>
#include <queue>
#include <vector>
using namespace std;

int main() {
    int k, n;
    if (!(cin >> k >> n) || k < 2 || n < 1) return 1;
    priority_queue<long long, vector<long long>, greater<long long>> pq;
    for (int i = 0; i < n; i++) {
        long long w;
        cin >> w;
        pq.push(w);
    }
    int rem = (n - 1) % (k - 1);
    int pad = rem == 0 ? 0 : (k - 1) - rem;
    for (int i = 0; i < pad; i++) pq.push(0);
    long long wpl = 0;
    while (pq.size() > 1) {
        long long sum = 0;
        for (int i = 0; i < k && !pq.empty(); i++) {
            sum += pq.top();
            pq.pop();
        }
        wpl += sum;
        pq.push(sum);
    }
    cout << pad << " " << wpl;
    return 0;
}
`,
        cases: [
          ["3 4 2 3 5 7", "1 22"],
          ["3 5 1 2 3 4 5", "0 21"],
          ["4 6 1 2 3 4 5 6", "1 27"],
        ],
      },
      {
        title: "前缀编码无歧义性校验（二叉字典树判定）",
        question: "编码集合 {0, 10, 101, 11} 是否为合法的前缀编码？",
        right: "0",
        wrong: "1",
        anchor: "if (isEnd[cur]) return false;",
        why: "合法前缀编码要求任一码字都不是另一码字的前缀，等价于所有码字都必须位于二叉字典树的叶结点（插入路径不能路过终点，且终点不能已有子分支）。",
        task: "把 101 改成 110 和 111（输入 4 0 10 110 111），确认返回 1。",
        word: "vector",
        code: String.raw`#include <iostream>
#include <string>
#include <vector>
using namespace std;

struct Trie {
    vector<int> ch0{0}, ch1{0}, isEnd{0};
    bool insert(const string& s) {
        int cur = 0;
        bool created = false;
        for (char c : s) {
            if (isEnd[cur]) return false;
            int nxt = (c == '0') ? ch0[cur] : ch1[cur];
            if (nxt == 0) {
                nxt = (int)ch0.size();
                ch0.push_back(0);
                ch1.push_back(0);
                isEnd.push_back(0);
                if (c == '0') ch0[cur] = nxt;
                else ch1[cur] = nxt;
                created = true;
            }
            cur = nxt;
        }
        if (isEnd[cur] || !created) return false;
        isEnd[cur] = 1;
        return true;
    }
};

int main() {
    int n;
    if (!(cin >> n) || n < 1) return 1;
    Trie tr;
    bool ok = true;
    for (int i = 0; i < n; i++) {
        string s;
        cin >> s;
        if (!tr.insert(s)) ok = false;
    }
    cout << (ok ? 1 : 0);
    return 0;
}
`,
        cases: [
          ["4 0 10 101 11", "0"],
          ["4 0 10 110 111", "1"],
          ["4 00 01 10 11", "1"],
        ],
      },
      {
        title: "哈夫曼比特流逐位无歧义解码器",
        question: "编码表 A=0, B=10, C=110, D=111 下，比特流 0101101110 解码结果是什么？",
        right: "ABCDA",
        wrong: "ABCA",
        anchor: "cur = (b == '0') ? left[cur] : right[cur];",
        why: "从根出发按 0 左 1 右步进，一旦落入叶结点立即输出对应字符并重置回根；若中途走到空指针或结束时未回到根，则比特流残缺报错 ERR。",
        task: "在末尾多加一个孤立比特 1（样例 3），验证解码器正确捕获截断错误。",
        word: "string",
        code: String.raw`#include <iostream>
#include <string>
#include <vector>
using namespace std;

int main() {
    int n;
    if (!(cin >> n) || n < 1) return 1;
    vector<int> left{0}, right{0};
    vector<char> sym{0};
    for (int i = 0; i < n; i++) {
        char ch;
        string code;
        cin >> ch >> code;
        int cur = 0;
        for (char b : code) {
            int nxt = (b == '0') ? left[cur] : right[cur];
            if (nxt == 0) {
                nxt = (int)left.size();
                left.push_back(0);
                right.push_back(0);
                sym.push_back(0);
                if (b == '0') left[cur] = nxt;
                else right[cur] = nxt;
            }
            cur = nxt;
        }
        sym[cur] = ch;
    }
    string bits, ans;
    cin >> bits;
    int cur = 0;
    for (char b : bits) {
        cur = (b == '0') ? left[cur] : right[cur];
        if (cur == 0) {
            cout << "ERR";
            return 0;
        }
        if (sym[cur] != 0) {
            ans.push_back(sym[cur]);
            cur = 0;
        }
    }
    if (cur != 0) cout << "ERR";
    else cout << ans;
    return 0;
}
`,
        cases: [
          ["4 A 0 B 10 C 110 D 111 0101101110", "ABCDA"],
          ["3 X 0 Y 10 Z 11 1101011", "ZXYZ"],
          ["3 A 0 B 10 C 11 0101", "ERR"],
        ],
      },
      {
        title: "哈夫曼变长编码 vs 定长编码压缩节省比特数",
        question: "4 种字符频次为 45, 13, 12, 30，哈夫曼编码比等长 2 位编码节省多少比特？",
        right: "20",
        wrong: "0",
        anchor: "int fixedLen = 1; while ((1 << fixedLen) < n) fixedLen++;",
        why: "n 种字符定长编码需 ⌈log2 n⌉ 位/字符；频次分布越不均衡，高频短码与低频长码带来的总比特节省（fixedBits - WPL）越显著。",
        task: "输入均匀分布 4 25 25 25 25，验证等频分布下哈夫曼与定长编码总长完全相同（节省 0）。",
        word: "while",
        code: String.raw`#include <functional>
#include <iostream>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

vector<int> lch, rch, wt;

long long dfsWpl(int u, int depth) {
    if (lch[u] == -1 && rch[u] == -1) return (long long)wt[u] * depth;
    return dfsWpl(lch[u], depth + 1) + dfsWpl(rch[u], depth + 1);
}

int main() {
    int n;
    if (!(cin >> n) || n < 2) return 1;
    priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> pq;
    long long totalFreq = 0;
    for (int i = 0; i < n; i++) {
        int f;
        cin >> f;
        totalFreq += f;
        int id = (int)wt.size();
        wt.push_back(f); lch.push_back(-1); rch.push_back(-1);
        pq.push({f, id});
    }
    while (pq.size() > 1) {
        auto a = pq.top(); pq.pop();
        auto b = pq.top(); pq.pop();
        int id = (int)wt.size();
        wt.push_back(a.first + b.first);
        lch.push_back(a.second);
        rch.push_back(b.second);
        pq.push({a.first + b.first, id});
    }
    long long wpl = dfsWpl(pq.top().second, 0);
    int fixedLen = 1; while ((1 << fixedLen) < n) fixedLen++;
    long long fixedBits = totalFreq * fixedLen;
    cout << wpl << " " << fixedBits << " " << (fixedBits - wpl);
    return 0;
}
`,
        cases: [
          ["4 45 13 12 30", "180 200 20"],
          ["4 25 25 25 25", "200 200 0"],
          ["5 50 20 15 10 5", "195 300 105"],
        ],
      },
    ],
  },

  // ==================== DS-U07: 外部多路归并、败者树与置换选择 ====================
  {
    id: "ds-u07",
    subject: "DS",
    folder: DS_STAGE_EXTRA,
    language: "c",
    knowledgeId: "ds.sort.external_merge",
    items: [
      {
        title: "k 路败者树建树与首轮冠军选出",
        question: "5 路败者树各路首元素为 [10, 9, 20, 6, 12]，建树后 ls[0] 冠军下标与冠军值是什么？",
        right: "3 6",
        wrong: "0 10",
        anchor: "if (leaf[s] > leaf[ls[t]])",
        why: "败者树内部结点 ls[1..k-1] 记录两两比较的败者，胜者 s 继续向上晋级直到 ls[0]；初始化时设置哨兵 leaf[k]=-∞ 并从 k-1 到 0 依次调整。",
        task: "观察 ls[0] 与 ls[1..k-1]，验证 0..k-1 恰好不重不漏各出现一次。",
        word: "while",
        code: String.raw`#include <limits.h>
#include <stdio.h>

int leaf[65], ls[65];

void adjust(int s, int k) {
    int t = (s + k) / 2;
    while (t > 0) {
        if (leaf[s] > leaf[ls[t]]) {
            int tmp = s; s = ls[t]; ls[t] = tmp;
        }
        t /= 2;
    }
    ls[0] = s;
}

int main(void) {
    int k;
    if (scanf("%d", &k) != 1 || k < 2 || k > 60) return 1;
    for (int i = 0; i < k; i++) {
        if (scanf("%d", &leaf[i]) != 1) return 1;
    }
    leaf[k] = INT_MIN;
    for (int i = 0; i < k; i++) ls[i] = k;
    for (int i = k - 1; i >= 0; i--) adjust(i, k);
    printf("%d %d |", ls[0], leaf[ls[0]]);
    for (int i = 1; i < k; i++) printf(" %d", ls[i]);
    return 0;
}
`,
        cases: [
          ["5 10 9 20 6 12", "3 6 | 1 0 2 4"],
          ["4 15 8 22 11", "1 8 | 3 0 2"],
          ["3 9 3 7", "1 3 | 0 2"],
        ],
      },
      {
        title: "败者树完整 k 路归并与调整比较次数",
        question: "3 路归并有序段 {4,15}、{1,9}、{6,12} 得到的最终有序序列是什么？",
        right: "1 4 6 9 12 15",
        wrong: "1 4 9 6 12 15",
        anchor: "int q = ls[0];",
        why: "每输出一个冠军 leaf[q] 并补入该路下一元素（耗尽填 +∞），只需沿父指针向上与既有败者比较 ⌈log2 k⌉ 次，总归并比较次数与 k 呈对数关系而非线性。",
        task: "比较 3 路与 4 路归并后的比较次数，体会败者树相比朴素 k-1 次扫描的加速。",
        word: "for",
        code: String.raw`#include <limits.h>
#include <stdio.h>

int runs[16][64], len[16], pos[16], leaf[20], ls[20];

void adjust(int s, int k, int *comps) {
    int t = (s + k) / 2;
    while (t > 0) {
        if (comps) (*comps)++;
        if (leaf[s] > leaf[ls[t]]) {
            int tmp = s; s = ls[t]; ls[t] = tmp;
        }
        t /= 2;
    }
    ls[0] = s;
}

int main(void) {
    int k, total = 0;
    if (scanf("%d", &k) != 1 || k < 2 || k > 16) return 1;
    for (int i = 0; i < k; i++) {
        if (scanf("%d", &len[i]) != 1 || len[i] > 64) return 1;
        for (int j = 0; j < len[i]; j++) scanf("%d", &runs[i][j]);
        total += len[i];
        leaf[i] = len[i] > 0 ? runs[i][0] : INT_MAX;
        pos[i] = 1;
    }
    leaf[k] = INT_MIN;
    for (int i = 0; i < k; i++) ls[i] = k;
    for (int i = k - 1; i >= 0; i--) adjust(i, k, NULL);
    int comps = 0;
    for (int i = 0; i < total; i++) {
        int q = ls[0];
        printf("%s%d", i == 0 ? "" : " ", leaf[q]);
        leaf[q] = pos[q] < len[q] ? runs[q][pos[q]++] : INT_MAX;
        adjust(q, k, &comps);
    }
    printf(" | %d", comps);
    return 0;
}
`,
        cases: [
          ["3 2 4 15 2 1 9 2 6 12", "1 4 6 9 12 15 | 10"],
          ["4 2 5 20 2 2 18 2 7 11 2 1 9", "1 2 5 7 9 11 18 20 | 16"],
          ["2 3 1 5 9 3 2 6 8", "1 2 5 6 8 9 | 6"],
        ],
      },
      {
        title: "置换-选择排序生成初始归并段长度模拟",
        question: "工作区容量 w=3，对 51 49 39 46 38 29 14 61 15 30 1 48 做置换-选择，共生成几段、第 1 段多长？",
        right: "3 4",
        wrong: "4 3",
        anchor: "if (used[i] && wa[i] >= lastOut)",
        why: "每次在工作区选不小于上次输出值 lastOut 的最小元素输出，并读入下一条记录；若新记录 < lastOut 则冻结给下一段，平均段长可达工作区容量 2w。",
        task: "输入已升序序列 3 6 10 20 30 40 50 60，观察可一次生成长度为 6 的单段。",
        word: "if",
        code: String.raw`#include <limits.h>
#include <stdio.h>

int main(void) {
    int w, n, a[128], wa[32], used[32] = {0}, runLens[64];
    if (scanf("%d%d", &w, &n) != 2 || w < 1 || w > 32 || n < 1 || n > 128) return 1;
    for (int i = 0; i < n; i++) scanf("%d", &a[i]);
    int idx = 0, alive = 0;
    for (int i = 0; i < w && idx < n; i++) {
        wa[i] = a[idx++];
        used[i] = 1;
        alive++;
    }
    int runs = 0, curLen = 0, lastOut = INT_MIN;
    while (alive > 0) {
        int best = -1;
        for (int i = 0; i < w; i++) {
            if (used[i] && wa[i] >= lastOut) {
                if (best < 0 || wa[i] < wa[best]) best = i;
            }
        }
        if (best < 0) {
            runLens[runs++] = curLen;
            curLen = 0;
            lastOut = INT_MIN;
            continue;
        }
        lastOut = wa[best];
        curLen++;
        if (idx < n) wa[best] = a[idx++];
        else { used[best] = 0; alive--; }
    }
    if (curLen > 0) runLens[runs++] = curLen;
    printf("%d |", runs);
    for (int i = 0; i < runs; i++) printf(" %d", runLens[i]);
    return 0;
}
`,
        cases: [
          ["3 12 51 49 39 46 38 29 14 61 15 30 1 48", "3 | 4 4 4"],
          ["3 6 10 20 30 40 50 60", "1 | 6"],
          ["3 5 30 20 10 5 1", "2 | 3 2"],
        ],
      },
      {
        title: "最佳归并树补虚段与最小磁盘读写 I/O 次数",
        question: "6 个长度分别为 5,10,12,15,20,30 块的归并段做 3 路最佳归并，补几个虚段、总读写 I/O 为多少？",
        right: "1 298",
        wrong: "0 318",
        anchor: "long long totalIO = 2 * wpl;",
        why: "最佳归并树即 k 叉哈夫曼树，需先补 (k-1)-(r-1)%(k-1) 个长度为 0 的虚段；每次归并读入并写回对应磁盘块，总 I/O 次数为 2×WPL。",
        task: "输入 3 5 2 3 6 9 12 与 4 5 10 20 30 40 50，验证虚段个数计算规律。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int k, r;
    if (scanf("%d%d", &k, &r) != 2 || k < 2 || r < 1 || r > 60) return 1;
    long long a[128];
    int n = r;
    for (int i = 0; i < r; i++) scanf("%lld", &a[i]);
    int rem = (r - 1) % (k - 1);
    int pad = rem == 0 ? 0 : (k - 1) - rem;
    for (int i = 0; i < pad; i++) a[n++] = 0;
    long long wpl = 0;
    while (n > 1) {
        for (int i = 0; i < n - 1; i++) {
            for (int j = i + 1; j < n; j++) {
                if (a[j] < a[i]) { long long t = a[i]; a[i] = a[j]; a[j] = t; }
            }
        }
        int take = n < k ? n : k;
        long long sum = 0;
        for (int i = 0; i < take; i++) sum += a[i];
        wpl += sum;
        for (int i = take; i < n; i++) a[i - take] = a[i];
        n = n - take + 1;
        a[n - 1] = sum;
    }
    long long totalIO = 2 * wpl;
    printf("%d %lld %lld", pad, wpl, totalIO);
    return 0;
}
`,
        cases: [
          ["3 6 5 10 12 15 20 30", "1 149 298"],
          ["3 5 2 3 6 9 12", "0 43 86"],
          ["4 5 10 20 30 40 50", "2 180 360"],
        ],
      },
      {
        title: "外部 k 路平衡归并趟数与总读写磁盘块数",
        question: "100 个磁盘块生成 16 个初始归并段，采用 4 路平衡归并，归并趟数与含初建段的总 I/O 块数分别是？",
        right: "2 600",
        wrong: "2 400",
        anchor: "long long totalIO = 2LL * B * (passes + 1);",
        why: "归并趟数 S = ⌈log_k r⌉；初建归并段需读写各 1 次（2B），每趟归并再读写各 1 次（2B），故总磁盘 I/O 块数 = 2B*(S+1)，切忌漏掉初建段的 +1！",
        task: "对比 4 路（100 16 4）与 2 路（100 16 2），观察增大归并路数如何直接削减磁盘 I/O。",
        word: "while",
        code: String.raw`#include <stdio.h>

int main(void) {
    int B, r, k;
    if (scanf("%d%d%d", &B, &r, &k) != 3 || B < 1 || r < 1 || k < 2) return 1;
    int passes = 0;
    long long cap = 1;
    while (cap < r) {
        cap *= k;
        passes++;
    }
    long long totalIO = 2LL * B * (passes + 1);
    printf("%d %lld", passes, totalIO);
    return 0;
}
`,
        cases: [
          ["100 16 4", "2 600"],
          ["100 16 2", "4 1000"],
          ["64 10 3", "3 512"],
        ],
      },
    ],
  },

  // ==================== CN-U01: 物理层速率、流水时延与 BDP ====================
  {
    id: "cn-u01",
    subject: "CN",
    folder: CN_STAGE,
    language: "c",
    knowledgeId: "cn.phy.capacity_delay",
    items: [
      {
        title: "奈奎斯特与香农信道极限速率双约束",
        question: "带宽 4000 Hz、16 电平、信噪比 S/N=15 的信道，实际可达最大比特率是多少 bps？",
        right: "16000.0",
        wrong: "32000.0",
        anchor: "double actual = cn < cs ? cn : cs;",
        why: "同时给出离散电平数 V 与信噪比 S/N 时，必须分别计算奈奎斯特上限 2W·log2(V) 与香农上限 W·log2(1+S/N)，取两者较小值。",
        task: "对比输入 3000 16 1023（奈氏受限）与 4000 16 15（香农受限），避免漏取最小值。",
        word: "while",
        code: String.raw`#include <stdio.h>

double myLog2(double x) {
    double res = 0.0;
    while (x >= 2.0) { x *= 0.5; res += 1.0; }
    while (x < 1.0) { x *= 2.0; res -= 1.0; }
    double frac = 0.5;
    for (int i = 0; i < 40; i++) {
        x *= x;
        if (x >= 2.0) { x *= 0.5; res += frac; }
        frac *= 0.5;
    }
    return res;
}

int main(void) {
    double W, V, sn;
    if (scanf("%lf%lf%lf", &W, &V, &sn) != 3 || W <= 0 || V < 2 || sn < 0) return 1;
    double cn = 2.0 * W * myLog2(V);
    double cs = W * myLog2(1.0 + sn);
    double actual = cn < cs ? cn : cs;
    printf("%.1f %.1f %.1f", cn, cs, actual);
    return 0;
}
`,
        cases: [
          ["4000 16 15", "32000.0 16000.0 16000.0"],
          ["3000 16 1023", "24000.0 30000.0 24000.0"],
          ["3000 8 1000", "18000.0 29901.7 18000.0"],
        ],
      },
      {
        title: "比特率、波特率与最小奈奎斯特带宽换算",
        question: "采用 16-QAM（16 种状态）调制传输 9600 bps 数据，码元速率（波特率）是多少 Baud？",
        right: "2400",
        wrong: "600",
        anchor: "while ((1 << k) < M) k++;",
        why: "每个码元携带 k = log2(M) 比特信息，故波特率 B = Rb / log2(M)（而非 Rb / M！），无码间串扰所需最小带宽 W = B / 2。",
        task: "把输入改为 48000 64（64-QAM），核对每码元 6 bit、波特率 8000 Baud。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    int Rb, M;
    if (scanf("%d%d", &Rb, &M) != 2 || Rb < 1 || M < 2) return 1;
    int k = 0;
    while ((1 << k) < M) k++;
    int baud = Rb / k;
    int minW = baud / 2;
    printf("%d %d %d", k, baud, minW);
    return 0;
}
`,
        cases: [
          ["9600 16", "4 2400 1200"],
          ["48000 64", "6 8000 4000"],
          ["12000 4", "2 6000 3000"],
        ],
      },
      {
        title: "分组交换流水线总时延（含首部与跳数）",
        question: "8000 bit 报文按 1000 bit 负载+100 bit 首部切分，经 3 段 10 Mbps、单段传播 50 μs 链路转发，总时延是多少 μs？",
        right: "1250.0",
        wrong: "2550.0",
        anchor: "double total = (cnt + hops - 1) * tx + hops * tp;",
        why: "切分为 cnt 个分组后，首分组经 hops 段链路完成发送和传播，后续 cnt-1 个分组以流水线每 tx 到达 1 个，总时延 = (cnt+hops-1)*tx + hops*tp。",
        task: "把负载改为 8000、首部 0（退化为报文交换），观察总时延暴增到 2550.0 μs。",
        word: "printf",
        code: String.raw`#include <stdio.h>

int main(void) {
    int M, P, H, hops;
    double R, tp;
    if (scanf("%d%d%d%d%lf%lf", &M, &P, &H, &hops, &R, &tp) != 6) return 1;
    if (P <= 0 || hops < 1 || R <= 0) return 1;
    int cnt = (M + P - 1) / P;
    double tx = (double)(P + H) / R;
    double total = (cnt + hops - 1) * tx + hops * tp;
    printf("%d %.1f %.1f", cnt, tx, total);
    return 0;
}
`,
        cases: [
          ["8000 1000 100 3 10 50", "8 110.0 1250.0"],
          ["8000 2000 100 3 10 50", "4 210.0 1410.0"],
          ["8000 8000 0 3 10 50", "1 800.0 2550.0"],
        ],
      },
      {
        title: "发送时延、传播时延与带宽时延积 BDP",
        question: "100 Mbps、长 20 km（波速 2×10^5 km/s）的链路上，单向带宽时延积 BDP 为多少 bit？",
        right: "10000",
        wrong: "12000",
        anchor: "double bdp = R * tp;",
        why: "发送时延 tx = 帧长(bit) / 速率；传播时延 tp = 距离 / 波速；带宽时延积 BDP = 速率 × 传播时延，表示满载时链路上“正在飞行”的比特数。",
        task: "改输入为千兆长链路 1000 1000 200 200000，观察高速广域网中 BDP 飙升到 100 万比特。",
        word: "scanf",
        code: String.raw`#include <stdio.h>

int main(void) {
    double Lbytes, R, D, V;
    if (scanf("%lf%lf%lf%lf", &Lbytes, &R, &D, &V) != 4 || R <= 0 || V <= 0) return 1;
    double tx = (Lbytes * 8.0) / R;
    double tp = (D / V) * 1e6;
    double bdp = R * tp;
    printf("%.1f %.1f %.0f", tx, tp, bdp);
    return 0;
}
`,
        cases: [
          ["1500 100 20 200000", "120.0 100.0 10000"],
          ["1000 1000 200 200000", "8.0 1000.0 1000000"],
          ["500 10 4 200000", "400.0 20.0 200"],
        ],
      },
      {
        title: "差分曼彻斯特编码电平序列与跳变计数",
        question: "差分曼彻斯特编码（初态低电平 0）编码 0110 时，共发生几次电平跳变？",
        right: "6",
        wrong: "4",
        anchor: "int first = (s[i] == '0') ? (1 - prev) : prev;",
        why: "差分曼彻斯特每个比特中点必跳变（用于时钟同步）；比特 0 在起始边界再跳变一次，比特 1 在起始边界不跳变，故总跳变数 = 位数 + 0 的个数。",
        task: "分别输入全 1 串 1111 与全 0 串 0000，验证跳变次数从 4 增至 8。",
        word: "for",
        code: String.raw`#include <stdio.h>
#include <string.h>

int main(void) {
    char s[128], out[256];
    if (scanf("%127s", s) != 1) return 1;
    int prev = 0, flips = 0, m = 0;
    int n = (int)strlen(s);
    for (int i = 0; i < n; i++) {
        int first = (s[i] == '0') ? (1 - prev) : prev;
        if (first != prev) flips++;
        int second = 1 - first;
        flips++;
        out[m++] = (char)('0' + first);
        out[m++] = (char)('0' + second);
        prev = second;
    }
    out[m] = '\0';
    printf("%s %d", out, flips);
    return 0;
}
`,
        cases: [
          ["0110", "10011010 6"],
          ["1111", "01100110 4"],
          ["0000", "10101010 8"],
        ],
      },
    ],
  },

  // ==================== CN-U02: 零比特填充、CRC 与 ARQ 滑动窗口 ====================
  {
    id: "cn-u02",
    subject: "CN",
    folder: CN_STAGE,
    language: "c",
    knowledgeId: "cn.dl.framing_arq",
    items: [
      {
        title: "HDLC 零比特填充与解填充可逆验证",
        question: "比特串 01111110111110 经零比特填充后，共插入了几个 0？",
        right: "2",
        wrong: "1",
        anchor: "if (ones == 5) { stuffed[m++] = '0'; ones = 0; ins++; }",
        why: "发送端每遇连续 5 个 1 立即插入 1 个 0，杜绝数据中出现帧定界符 01111110；接收端每见连续 5 个 1 即删除其后的 0，严格可逆。",
        task: "输入 10 个连续 1（1111111111），确认会分成两段各插 1 个 0，恢复结果完全一致。",
        word: "if",
        code: String.raw`#include <stdio.h>
#include <string.h>

int main(void) {
    char s[128], stuffed[256], restored[128];
    if (scanf("%127s", s) != 1) return 1;
    int ones = 0, m = 0, ins = 0;
    for (int i = 0; s[i]; i++) {
        stuffed[m++] = s[i];
        if (s[i] == '1') {
            ones++;
            if (ones == 5) { stuffed[m++] = '0'; ones = 0; ins++; }
        } else {
            ones = 0;
        }
    }
    stuffed[m] = '\0';
    int k = 0;
    ones = 0;
    for (int i = 0; i < m; i++) {
        restored[k++] = stuffed[i];
        if (stuffed[i] == '1') {
            ones++;
            if (ones == 5) { i++; ones = 0; }
        } else {
            ones = 0;
        }
    }
    restored[k] = '\0';
    printf("%s %d %d", stuffed, ins, strcmp(s, restored) == 0);
    return 0;
}
`,
        cases: [
          ["01111110111110", "0111110101111100 2 1"],
          ["1111111111", "111110111110 2 1"],
          ["1111011110", "1111011110 0 1"],
        ],
      },
      {
        title: "CRC 循环冗余校验码 FCS 生成与收端检错",
        question: "数据 101001、生成多项式 1101（x^3+x^2+1）算得的 3 位 CRC 校验码 FCS 是什么？",
        right: "001",
        wrong: "011",
        anchor: "if (buf[i] == '1')",
        why: "先在数据末尾补 r=len(G)-1 个 0，再与生成多项式做模 2 除法（按位异或，无借位）得 r 位余数 FCS；发送 D+FCS，收端再模 2 除 G 余数必全 0。",
        task: "输入教材经典样例 1101011011 10011，核对 4 位余数为 1110 且收端校验为 1。",
        word: "for",
        code: String.raw`#include <stdio.h>
#include <string.h>

void mod2div(char *buf, int n, const char *g, int gl) {
    for (int i = 0; i <= n - gl; i++) {
        if (buf[i] == '1') {
            for (int j = 0; j < gl; j++) {
                buf[i + j] = (buf[i + j] == g[j]) ? '0' : '1';
            }
        }
    }
}

int main(void) {
    char d[128], g[32], buf[160], frame[160];
    if (scanf("%127s%31s", d, g) != 2) return 1;
    int dl = (int)strlen(d), gl = (int)strlen(g), r = gl - 1;
    strcpy(buf, d);
    for (int i = 0; i < r; i++) buf[dl + i] = '0';
    buf[dl + r] = '\0';
    mod2div(buf, dl + r, g, gl);
    char fcs[32];
    memcpy(fcs, buf + dl, (size_t)r);
    fcs[r] = '\0';
    strcpy(frame, d);
    strcat(frame, fcs);
    strcpy(buf, frame);
    mod2div(buf, dl + r, g, gl);
    int ok = 1;
    for (int i = dl; i < dl + r; i++) if (buf[i] != '0') ok = 0;
    printf("%s %s %d", fcs, frame, ok);
    return 0;
}
`,
        cases: [
          ["101001 1101", "001 101001001 1"],
          ["1101011011 10011", "1110 11010110111110 1"],
          ["10110 1011", "000 10110000 1"],
        ],
      },
      {
        title: "GBN 与 SR 协议序号位数和合法窗口上限",
        question: "采用 3 位帧序号编码时，GBN 最大发送窗口与 SR 最大发送窗口分别是多少？",
        right: "7 4",
        wrong: "8 4",
        anchor: "int srMax = 1 << (k - 1);",
        why: "k 位序号共有 2^k 个编号，无歧义须满足 WT + WR <= 2^k 且 WR <= WT：GBN 固定 WR=1 故 WT_max = 2^k - 1；SR 均衡取 WT_max = WR_max = 2^(k-1)。",
        task: "把输入改为 3 5 4，验证 WT+WR = 9 > 8 导致 SR 新旧帧序号重叠非法（输出 0）。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    int k, wt, wr;
    if (scanf("%d%d%d", &k, &wt, &wr) != 3 || k < 1 || k > 15) return 1;
    int totalSeq = 1 << k;
    int gbnMax = totalSeq - 1;
    int srMax = 1 << (k - 1);
    int srLegal = (wt >= 1 && wr >= 1 && wr <= wt && wt + wr <= totalSeq);
    printf("%d %d %d", gbnMax, srMax, srLegal);
    return 0;
}
`,
        cases: [
          ["3 4 4", "7 4 1"],
          ["3 5 4", "7 4 0"],
          ["4 8 8", "15 8 1"],
        ],
      },
      {
        title: "滑动窗口（停等/GBN/SR）信道利用率与满载窗口",
        question: "帧长 1000 bit、速率 1 Mbps、单程传播 1000 μs（忽略确认帧），停等协议利用率（%）与跑满 100% 所需最小窗口是？",
        right: "33.33 3",
        wrong: "50.00 2",
        anchor: "double util = (W * td) / cycle;",
        why: "一个周期耗时 T_cycle = Td + 2*Tp + Tack；窗口为 W 时信道利用率 U = min(1, W*Td / T_cycle)，跑满链路至少需 W >= ⌈T_cycle / Td⌉。",
        task: "把窗口 W 从 1 改为 3，验证利用率恰好提升到 100.00%。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    double L, Lack, R, tp;
    int W;
    if (scanf("%lf%lf%lf%lf%d", &L, &Lack, &R, &tp, &W) != 5 || R <= 0 || W < 1) return 1;
    double td = L / R;
    double tack = Lack / R;
    double cycle = td + 2.0 * tp + tack;
    double util = (W * td) / cycle;
    if (util > 1.0) util = 1.0;
    int minW = (int)((cycle + td - 1e-9) / td);
    printf("%.2f %d", util * 100.0, minW);
    return 0;
}
`,
        cases: [
          ["1000 0 1 1000 1", "33.33 3"],
          ["1000 0 1 1000 3", "100.00 3"],
          ["4000 200 10 400 2", "65.57 4"],
        ],
      },
      {
        title: "GBN 累积确认回退重传 vs SR 选择重传帧数对比",
        question: "窗口 W=4 的 GBN 连续发送 8 帧（0~7），若 2 号帧首次丢失，GBN 与 SR 分别共发送多少帧？",
        right: "12 9",
        wrong: "9 9",
        anchor: "if (nextSeq == lostIdx && !dropped)",
        why: "GBN 接收端不缓存失序帧，2 号帧丢失后窗口内已发出的 3,4,5 号帧均被丢弃，超时后全部回退重发（多发 W 帧）；SR 仅重传丢失的 2 号帧（多发 1 帧）。",
        task: "将丢失帧位置改为靠近末尾的 6 号帧（8 4 6），观察回退重传数缩减为 2 帧。",
        word: "while",
        code: String.raw`#include <stdio.h>

int main(void) {
    int total, W, lostIdx;
    if (scanf("%d%d%d", &total, &W, &lostIdx) != 3 || total < 1 || W < 1) return 1;
    int base = 0, nextSeq = 0, dropped = 0, failAt = -1, gbnSent = 0;
    while (base < total) {
        while (nextSeq < total && nextSeq < base + W) {
            gbnSent++;
            if (nextSeq == lostIdx && !dropped) {
                dropped = 1;
                failAt = lostIdx;
            }
            nextSeq++;
        }
        if (base == failAt) {
            nextSeq = base;
            failAt = -1;
        } else {
            base++;
        }
    }
    int srSent = total + (lostIdx >= 0 && lostIdx < total ? 1 : 0);
    printf("%d %d", gbnSent, srSent);
    return 0;
}
`,
        cases: [
          ["8 4 2", "12 9"],
          ["8 4 6", "10 9"],
          ["6 3 0", "9 7"],
        ],
      },
    ],
  },

  // ==================== CN-U03: CSMA/CD、退避与以太网交换机 ====================
  {
    id: "cn-u03",
    subject: "CN",
    folder: CN_STAGE,
    language: "c",
    knowledgeId: "cn.dl.csmacd_switch",
    items: [
      {
        title: "CSMA/CD 争用期 2τ 与最小帧长字节计算",
        question: "100 Mbps 以太网最大距离 1000 m、波速 200 m/μs，CSMA/CD 最小帧长是多少字节？",
        right: "125",
        wrong: "64",
        anchor: "long long minBits = (2LL * D * R + V - 1) / V;",
        why: "为确保帧发送结束前必能检测到最远端冲突，须满足 L_min / R >= 2*D/V，即 L_min = ⌈2*D*R/V⌉ 比特，再向上取整除 8 得字节数。",
        task: "输入 10 5120 200，验证经典 10 Mbps 以太网 51.2 μs 争用期恰好对应 64 字节最小帧长。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    long long R, D, V;
    if (scanf("%lld%lld%lld", &R, &D, &V) != 3 || R <= 0 || D <= 0 || V <= 0) return 1;
    double twoTau = (2.0 * D) / V;
    long long minBits = (2LL * D * R + V - 1) / V;
    long long minBytes = (minBits + 7) / 8;
    printf("%.1f %lld %lld", twoTau, minBits, minBytes);
    return 0;
}
`,
        cases: [
          ["100 1000 200", "10.0 1000 125"],
          ["10 5120 200", "51.2 512 64"],
          ["1000 200 200", "2.0 2000 250"],
        ],
      },
      {
        title: "截断二进制指数退避算法（上限与丢帧判定）",
        question: "以太网帧发生第 12 次连续冲突时，截断二进制指数退避的随机整数上限 2^m - 1 是多少？",
        right: "1023",
        wrong: "4095",
        anchor: "int m = k < 10 ? k : 10;",
        why: "第 k 次冲突取 m = min(k, 10)，从 [0, 2^m - 1] 随机选 r 并退避 r × 51.2 μs；超过 10 次上限锁死在 1023，满 16 次仍冲突则放弃发送（ABORT）。",
        task: "依次测试 k=3、k=12（截断在 1023）与 k=16（直接 ABORT 丢弃）。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    int k, r;
    if (scanf("%d%d", &k, &r) != 2 || k < 1) return 1;
    if (k >= 16) {
        printf("ABORT");
        return 0;
    }
    int m = k < 10 ? k : 10;
    int maxR = (1 << m) - 1;
    double waitUs = r * 51.2;
    printf("%d %.1f", maxR, waitUs);
    return 0;
}
`,
        cases: [
          ["12 100", "1023 5120.0"],
          ["3 5", "7 256.0"],
          ["16 0", "ABORT"],
        ],
      },
      {
        title: "以太网交换机 MAC 自学习与转发/泛洪/过滤模拟",
        question: "端口 1 已学习到 MAC=10，当端口 1 再次收到源 MAC=30、目的 MAC=10 的帧时，交换机如何处理？",
        right: "DROP",
        wrong: "FWD 1",
        anchor: "else if (table[dst] == inPort)",
        why: "交换机每收一帧先登记源 MAC→入端口；再查目的 MAC：广播或未知则泛洪 FLOOD，查得出口等于入端口则同网段丢弃过滤 DROP，否则单播转发 FWD。",
        task: "追踪样例 1 的 4 个帧，观察何时从 FLOOD 变为精确 FWD 与过滤 DROP。",
        word: "else",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n, table[128] = {0};
    if (scanf("%d", &n) != 1 || n < 1) return 1;
    for (int i = 0; i < n; i++) {
        int inPort, src, dst;
        if (scanf("%d%d%d", &inPort, &src, &dst) != 3) return 1;
        table[src] = inPort;
        if (i > 0) printf("; ");
        if (dst == 0 || table[dst] == 0) {
            printf("FLOOD");
        } else if (table[dst] == inPort) {
            printf("DROP");
        } else {
            printf("FWD %d", table[dst]);
        }
    }
    return 0;
}
`,
        cases: [
          ["4 1 10 20 2 20 10 1 30 10 3 40 0", "FLOOD; FWD 1; DROP; FLOOD"],
          ["3 1 1 2 2 2 3 3 3 1", "FLOOD; FLOOD; FWD 1"],
          ["3 1 5 6 2 6 5 1 5 6", "FLOOD; FWD 1; FWD 2"],
        ],
      },
      {
        title: "VLAN 802.1Q 虚拟局域网广播域隔离转发",
        question: "6 端口交换机各口 VLAN 为 [10,10,20,10,20,30]，端口 1 收到广播帧后转发到哪些端口？",
        right: "2 4",
        wrong: "2 3 4 5 6",
        anchor: "if (p != inPort && vlan[p] == vlan[inPort])",
        why: "VLAN 在数据链路层把一台物理交换机逻辑切分为多个独立广播域，广播帧仅向同 VLAN 的其余端口转发，绝不跨 VLAN 泛洪。",
        task: "将入端口改为端口 6（VLAN 30 独苗），确认转发计数为 0 NONE。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int P, inPort, vlan[65], out[65], cnt = 0;
    if (scanf("%d%d", &P, &inPort) != 2 || P < 1 || P > 64) return 1;
    for (int p = 1; p <= P; p++) scanf("%d", &vlan[p]);
    for (int p = 1; p <= P; p++) {
        if (p != inPort && vlan[p] == vlan[inPort]) {
            out[cnt++] = p;
        }
    }
    printf("%d", cnt);
    if (cnt == 0) {
        printf(" NONE");
    } else {
        for (int i = 0; i < cnt; i++) printf(" %d", out[i]);
    }
    return 0;
}
`,
        cases: [
          ["6 1 10 10 20 10 20 30", "2 2 4"],
          ["6 6 10 10 20 10 20 30", "0 NONE"],
          ["5 3 20 10 20 20 10", "2 1 4"],
        ],
      },
      {
        title: "集线器/交换机/路由器拓扑冲突域与广播域计数",
        question: "1 台交换机下挂 2 台集线器、每台集线器接 2 台主机，该网络共有几个冲突域和几个广播域？",
        right: "2 1",
        wrong: "4 2",
        anchor: "if (type[u] == 1) unite(cd, e1, e2);",
        why: "物理层集线器不隔离冲突域也不隔离广播域；链路层交换机隔离冲突域但不隔离广播域；网络层路由器同时隔离冲突域和广播域。用并查集合并同域链路即可精确求解。",
        task: "对比“1 交换机+2 集线器”与“1 路由器+2 交换机”，看懂三层设备隔离规律。",
        word: "int",
        code: String.raw`#include <stdio.h>

int findp(int *p, int x) {
    while (p[x] != x) { p[x] = p[p[x]]; x = p[x]; }
    return x;
}

void unite(int *p, int a, int b) {
    a = findp(p, a);
    b = findp(p, b);
    if (a != b) p[a] = b;
}

int main(void) {
    int V, E, type[65], eu[128], ev[128], cd[128], bd[128];
    if (scanf("%d%d", &V, &E) != 2 || V < 1 || E < 1 || E > 128) return 1;
    for (int i = 1; i <= V; i++) scanf("%d", &type[i]);
    for (int i = 0; i < E; i++) {
        scanf("%d%d", &eu[i], &ev[i]);
        cd[i] = bd[i] = i;
    }
    for (int e1 = 0; e1 < E; e1++) {
        for (int e2 = e1 + 1; e2 < E; e2++) {
            int u = 0;
            if (eu[e1] == eu[e2] || eu[e1] == ev[e2]) u = eu[e1];
            else if (ev[e1] == eu[e2] || ev[e1] == ev[e2]) u = ev[e1];
            if (u != 0) {
                if (type[u] == 1) unite(cd, e1, e2);
                if (type[u] == 1 || type[u] == 2) unite(bd, e1, e2);
            }
        }
    }
    int cdCnt = 0, bdCnt = 0;
    for (int i = 0; i < E; i++) {
        if (findp(cd, i) == i) cdCnt++;
        if (findp(bd, i) == i) bdCnt++;
    }
    printf("%d %d", cdCnt, bdCnt);
    return 0;
}
`,
        cases: [
          ["7 6 2 1 1 0 0 0 0 1 2 1 3 2 4 2 5 3 6 3 7", "2 1"],
          ["7 6 3 2 2 0 0 0 0 1 2 1 3 2 4 2 5 3 6 3 7", "6 2"],
          ["5 4 1 0 0 0 0 1 2 1 3 1 4 1 5", "1 1"],
        ],
      },
    ],
  },

  // ==================== CN-U04: CIDR/VLSM、LPM 与 IPv4 分片 ====================
  {
    id: "cn-u04",
    subject: "CN",
    folder: CN_STAGE,
    language: "c",
    knowledgeId: "cn.net.cidr_ipv4",
    items: [
      {
        title: "CIDR 网络地址、广播地址与可用主机数",
        question: "IP 地址 192.168.10.130/26 的网络地址、广播地址和可用主机数分别是多少？",
        right: "192.168.10.128 192.168.10.191 62",
        wrong: "192.168.10.128 192.168.10.255 64",
        anchor: "unsigned mask = (~0u) << (32 - p);",
        why: "子网掩码高 p 位为 1，低 32-p 位为 0；IP 与掩码按位与得网络地址，网络地址或掩码取反得广播地址；主机数须减 2（扣除全 0 网络号与全 1 广播号）。",
        task: "输入 172 16 35 100 20 和 10 0 0 5 30，验证跨字节掩码与点对点 /30 子网。",
        word: "printf",
        code: String.raw`#include <stdio.h>

void printIp(unsigned ip) {
    printf("%u.%u.%u.%u", (ip >> 24) & 255u, (ip >> 16) & 255u, (ip >> 8) & 255u, ip & 255u);
}

int main(void) {
    unsigned a, b, c, d;
    int p;
    if (scanf("%u%u%u%u%d", &a, &b, &c, &d, &p) != 5 || p < 1 || p > 30) return 1;
    unsigned ip = (a << 24) | (b << 16) | (c << 8) | d;
    unsigned mask = (~0u) << (32 - p);
    unsigned net = ip & mask;
    unsigned bcast = net | (~mask);
    unsigned hosts = (1u << (32 - p)) - 2u;
    printIp(net);
    putchar(' ');
    printIp(bcast);
    printf(" %u", hosts);
    return 0;
}
`,
        cases: [
          ["192 168 10 130 26", "192.168.10.128 192.168.10.191 62"],
          ["172 16 35 100 20", "172.16.32.0 172.16.47.255 4094"],
          ["10 0 0 5 30", "10.0.0.4 10.0.0.7 2"],
        ],
      },
      {
        title: "VLSM 变长子网按需从大到小划分器",
        question: "将 192.168.1.0/24 依次划分满足 100、50、20 台主机的子网，第 3 个子网的前缀是什么？",
        right: "192.168.1.192/27",
        wrong: "192.168.1.192/28",
        anchor: "while ((1u << hb) - 2u < req) hb++;",
        why: "VLSM 必须按主机需求降序分配：每个子网求满足 2^hb - 2 >= req 的最小主机位数 hb，前缀为 32-hb，块大小 2^hb，保证自然边界对齐且不重叠。",
        task: "输入 192 168 2 0 25 2 70 50，验证地址块不足时正确输出 OVERFLOW。",
        word: "while",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned a, b, c, d;
    int p, k;
    if (scanf("%u%u%u%u%d%d", &a, &b, &c, &d, &p, &k) != 6 || p < 1 || p > 30 || k < 1 || k > 16) return 1;
    unsigned base = ((a << 24) | (b << 16) | (c << 8) | d) & ((~0u) << (32 - p));
    unsigned long long cur = base;
    unsigned long long end = (unsigned long long)base + (1ULL << (32 - p));
    unsigned outIp[16];
    int outP[16];
    for (int i = 0; i < k; i++) {
        unsigned req;
        if (scanf("%u", &req) != 1) return 1;
        int hb = 2;
        while ((1u << hb) - 2u < req) hb++;
        unsigned long long sz = 1ULL << hb;
        if (cur + sz > end) {
            printf("OVERFLOW");
            return 0;
        }
        outIp[i] = (unsigned)cur;
        outP[i] = 32 - hb;
        cur += sz;
    }
    for (int i = 0; i < k; i++) {
        unsigned ip = outIp[i];
        printf("%s%u.%u.%u.%u/%d", i ? " " : "",
               (ip >> 24) & 255u, (ip >> 16) & 255u, (ip >> 8) & 255u, ip & 255u, outP[i]);
    }
    return 0;
}
`,
        cases: [
          ["192 168 1 0 24 3 100 50 20", "192.168.1.0/25 192.168.1.128/26 192.168.1.192/27"],
          ["10 1 0 0 24 3 60 60 10", "10.1.0.0/26 10.1.0.64/26 10.1.0.128/28"],
          ["192 168 2 0 25 2 70 50", "OVERFLOW"],
        ],
      },
      {
        title: "路由器最长前缀匹配（LPM）与默认路由查表",
        question: "路由表含 0.0.0.0/0(跳0)、192.168.0.0/16(跳1)、192.168.1.0/24(跳2)、192.168.1.128/25(跳3)，目的 IP 192.168.1.200 命中哪一跳及前缀长度？",
        right: "3 25",
        wrong: "2 24",
        anchor: "unsigned mask = p == 0 ? 0u : ((~0u) << (32 - p));",
        why: "CIDR 路由查表将目的 IP 分别与每条表项掩码相与，若多条同时匹配则选择前缀长度 plen 最长者；所有特定路由均不匹配时由默认路由 0.0.0.0/0 兜底。",
        task: "将目的地址改成 192.168.1.50 和 10.1.2.3，观察命中结果切换至 /24 和默认路由 /0。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 64) return 1;
    unsigned net[64];
    int plen[64], hop[64];
    for (int i = 0; i < n; i++) {
        unsigned a, b, c, d;
        if (scanf("%u%u%u%u%d%d", &a, &b, &c, &d, &plen[i], &hop[i]) != 6) return 1;
        net[i] = (a << 24) | (b << 16) | (c << 8) | d;
    }
    unsigned da, db, dc, dd;
    if (scanf("%u%u%u%u", &da, &db, &dc, &dd) != 4) return 1;
    unsigned dst = (da << 24) | (db << 16) | (dc << 8) | dd;
    int bestHop = -1, bestPlen = -1;
    for (int i = 0; i < n; i++) {
        int p = plen[i];
        unsigned mask = p == 0 ? 0u : ((~0u) << (32 - p));
        if ((dst & mask) == (net[i] & mask) && p > bestPlen) {
            bestPlen = p;
            bestHop = hop[i];
        }
    }
    printf("%d %d", bestHop, bestPlen);
    return 0;
}
`,
        cases: [
          ["4 0 0 0 0 0 0 192 168 0 0 16 1 192 168 1 0 24 2 192 168 1 128 25 3 192 168 1 200", "3 25"],
          ["4 0 0 0 0 0 0 192 168 0 0 16 1 192 168 1 0 24 2 192 168 1 128 25 3 192 168 1 50", "2 24"],
          ["4 0 0 0 0 0 0 192 168 0 0 16 1 192 168 1 0 24 2 192 168 1 128 25 3 10 1 2 3", "0 0"],
        ],
      },
      {
        title: "CIDR 路由聚合（超网最长公共前缀计算）",
        question: "将 202.118.1.0/24 与 202.118.2.0/24 聚合成最短公共超网，结果是什么？",
        right: "202.118.0.0/22",
        wrong: "202.118.1.0/23",
        anchor: "unsigned diff = lo ^ hi;",
        why: "聚合需找覆盖所有子网地址范围 [minNet, maxBcast] 的最长公共高位前缀：1(01) 与 2(10) 在第 23、24 位均不同，故公共前缀降至 /22，网络号清零为 202.118.0.0/22。",
        task: "对比 192.168.4.0/24~7.0/24 聚合与 172.16.0.0/24+1.0/25 聚合结果。",
        word: "while",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 1) return 1;
    unsigned lo = 0xFFFFFFFFu, hi = 0u;
    for (int i = 0; i < n; i++) {
        unsigned a, b, c, d;
        int p;
        if (scanf("%u%u%u%u%d", &a, &b, &c, &d, &p) != 5 || p < 1 || p > 32) return 1;
        unsigned ip = (a << 24) | (b << 16) | (c << 8) | d;
        unsigned mask = (~0u) << (32 - p);
        unsigned net = ip & mask;
        unsigned bcast = net | (~mask);
        if (net < lo) lo = net;
        if (bcast > hi) hi = bcast;
    }
    unsigned diff = lo ^ hi;
    int hostBits = 0;
    while (diff > 0) {
        diff >>= 1;
        hostBits++;
    }
    int superP = 32 - hostBits;
    unsigned superMask = superP == 0 ? 0u : ((~0u) << hostBits);
    unsigned superNet = lo & superMask;
    printf("%u.%u.%u.%u/%d",
           (superNet >> 24) & 255u, (superNet >> 16) & 255u,
           (superNet >> 8) & 255u, superNet & 255u, superP);
    return 0;
}
`,
        cases: [
          ["2 202 118 1 0 24 202 118 2 0 24", "202.118.0.0/22"],
          ["4 192 168 4 0 24 192 168 5 0 24 192 168 6 0 24 192 168 7 0 24", "192.168.4.0/22"],
          ["2 172 16 0 0 24 172 16 1 0 25", "172.16.0.0/23"],
        ],
      },
      {
        title: "IPv4 分片计算（8 字节对齐、MF 标志与片偏移）",
        question: "总长 2020B（首部 20B）的 IPv4 分组经 MTU=800B 链路分片，第 1 片总长与第 2 片片偏移分别是？",
        right: "796 97",
        wrong: "800 98",
        anchor: "int maxData = ((mtu - hdr) / 8) * 8;",
        why: "IPv4 片偏移以 8 字节为单位，除末片外每片数据负载必须是 8 的整数倍：MTU-首部=780 不能被 8 整除，向下取整为 776B，故首片总长 796B，次片片偏移 776/8=97。",
        task: "输入经典 3820 20 1420 与无需分片的 1000 20 1500，核对 MF 末片置 0。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int totalLen, hdr, mtu;
    if (scanf("%d%d%d", &totalLen, &hdr, &mtu) != 3 || totalLen <= hdr || mtu <= hdr) return 1;
    int dataLen = totalLen - hdr;
    int maxData = ((mtu - hdr) / 8) * 8;
    int cnt = (dataLen + maxData - 1) / maxData;
    printf("%d", cnt);
    for (int i = 0; i < cnt; i++) {
        int start = i * maxData;
        int fragData = (i == cnt - 1) ? (dataLen - start) : maxData;
        int fragTotal = hdr + fragData;
        int mf = (i == cnt - 1) ? 0 : 1;
        int off = start / 8;
        printf(" %d/%d/%d", fragTotal, mf, off);
    }
    return 0;
}
`,
        cases: [
          ["2020 20 800", "3 796/1/0 796/1/97 468/0/194"],
          ["3820 20 1420", "3 1420/1/0 1420/1/175 1020/0/350"],
          ["1000 20 1500", "1 1000/0/0"],
        ],
      },
    ],
  },

  // ==================== CN-U05: RIP、TCP 序号拥塞与 HTTP RTT ====================
  {
    id: "cn-u05",
    subject: "CN",
    folder: CN_STAGE,
    language: "c",
    knowledgeId: "cn.trans.rip_tcp_http",
    items: [
      {
        title: "RIP 距离向量路由表更新规则（16 跳不可达）",
        question: "路由表已有 (网络1, 距离5, 下一跳R2)，现收到 R2 发来 (网络1, 距离6)，更新后该表项距离是多少？",
        right: "7",
        wrong: "5",
        anchor: "else if (tab[idx].hop == nb || newDist < tab[idx].dist)",
        why: "RIP 收到邻居 nb 通告先将距离加 1（封顶 16 表示不可达）：新目的直接加入；若原表项下一跳正是 nb，则无论距离变大变小都必须覆盖更新；否则仅在更短时更新。",
        task: "输入样例 2（邻居通告距离 15 变 16 不可达，另一路非同跳更差则忽略），检验全部四条分支。",
        word: "struct",
        code: String.raw`#include <stdio.h>

struct Route { int net, dist, hop; };

int main(void) {
    int n, nb, m;
    struct Route tab[32];
    if (scanf("%d", &n) != 1 || n < 0 || n > 32) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d%d%d", &tab[i].net, &tab[i].dist, &tab[i].hop) != 3) return 1;
    }
    if (scanf("%d%d", &nb, &m) != 2) return 1;
    for (int i = 0; i < m; i++) {
        int net, adv;
        if (scanf("%d%d", &net, &adv) != 2) return 1;
        int newDist = adv + 1;
        if (newDist > 16) newDist = 16;
        int idx = -1;
        for (int j = 0; j < n; j++) if (tab[j].net == net) idx = j;
        if (idx < 0) {
            tab[n].net = net; tab[n].dist = newDist; tab[n].hop = nb; n++;
        } else if (tab[idx].hop == nb || newDist < tab[idx].dist) {
            tab[idx].dist = newDist;
            tab[idx].hop = nb;
        }
    }
    for (int i = 0; i < n - 1; i++) {
        for (int j = i + 1; j < n; j++) {
            if (tab[j].net < tab[i].net) {
                struct Route t = tab[i]; tab[i] = tab[j]; tab[j] = t;
            }
        }
    }
    for (int i = 0; i < n; i++) {
        printf("%s%d:%d:%d", i ? " " : "", tab[i].net, tab[i].dist, tab[i].hop);
    }
    return 0;
}
`,
        cases: [
          ["3 1 5 2 2 3 4 3 8 2 2 4 1 6 2 1 3 8 4 4", "1:7:2 2:2:2 3:9:2 4:5:2"],
          ["2 1 4 3 2 2 5 3 2 1 15 2 2", "1:16:3 2:2:5"],
          ["2 1 3 2 2 5 3 4 2 1 2 2 3", "1:3:2 2:4:4"],
        ],
      },
      {
        title: "TCP 字节序号、失序缓存与累积确认号推演",
        question: "接收方期望 seq=100，依次收到 (100,300B)、(600,100B)、(400,200B)，前三次返回的累积 ACK 号依次是什么？",
        right: "400 400 700",
        wrong: "400 700 600",
        anchor: "while (rcvNxt - base < 4096 && got[rcvNxt - base]) rcvNxt++;",
        why: "TCP 按字节编号并采用累积确认：收到失序段 (600,100) 时先缓存但仍重复确认缺口起点 400；一旦 (400,200) 补齐空洞，ACK 立即越过缓存段跳至 700。",
        task: "测试样例 3（先来失序段再补齐并收到重复段），验证重复段不会回退确认号。",
        word: "while",
        code: String.raw`#include <stdio.h>

int main(void) {
    int base, n;
    if (scanf("%d%d", &base, &n) != 2 || n < 1) return 1;
    int got[4096] = {0};
    int rcvNxt = base;
    for (int i = 0; i < n; i++) {
        int seq, len;
        if (scanf("%d%d", &seq, &len) != 2) return 1;
        for (int j = 0; j < len; j++) {
            int off = seq + j - base;
            if (off >= 0 && off < 4096) got[off] = 1;
        }
        while (rcvNxt - base < 4096 && got[rcvNxt - base]) rcvNxt++;
        printf("%s%d", i ? " " : "", rcvNxt);
    }
    return 0;
}
`,
        cases: [
          ["100 4 100 300 600 100 400 200 700 50", "400 400 700 750"],
          ["1 3 1 200 201 300 501 100", "201 501 601"],
          ["500 3 700 100 500 200 500 200", "500 800 800"],
        ],
      },
      {
        title: "TCP Reno 拥塞控制（慢开始/拥塞避免/超时/快恢复）",
        question: "TCP 初始 cwnd=1、ssthresh=16，连续 5 轮正常确认达 cwnd=17 时发生超时，新 ssthresh 与 cwnd 是多少？",
        right: "8 1",
        wrong: "8 8",
        anchor: "if (cwnd < ssthresh)",
        why: "cwnd < ssthresh 时慢开始倍增（不超过 ssthresh），否则拥塞避免每轮 +1；超时令 ssthresh=max(2, cwnd/2) 且 cwnd=1；3 次冗余 ACK 快恢复令 cwnd=新 ssthresh。",
        task: "运行样例 2（输入含事件 2 快重传与 8→12 触顶 ssthresh），对比超时与快恢复差异。",
        word: "else",
        code: String.raw`#include <stdio.h>

int main(void) {
    int ssthresh, n, cwnd = 1;
    if (scanf("%d%d", &ssthresh, &n) != 2 || ssthresh < 2 || n < 1) return 1;
    for (int i = 0; i < n; i++) {
        int ev;
        if (scanf("%d", &ev) != 1) return 1;
        if (ev == 0) {
            if (cwnd < ssthresh) {
                cwnd *= 2;
                if (cwnd > ssthresh) cwnd = ssthresh;
            } else {
                cwnd += 1;
            }
        } else if (ev == 1) {
            ssthresh = cwnd / 2;
            if (ssthresh < 2) ssthresh = 2;
            cwnd = 1;
        } else {
            ssthresh = cwnd / 2;
            if (ssthresh < 2) ssthresh = 2;
            cwnd = ssthresh;
        }
        printf("%s%d", i ? " " : "", cwnd);
    }
    printf(" | %d", ssthresh);
    return 0;
}
`,
        cases: [
          ["16 8 0 0 0 0 0 1 0 0", "2 4 8 16 17 1 2 4 | 8"],
          ["12 6 0 0 0 0 2 0", "2 4 8 12 6 7 | 6"],
          ["4 4 0 1 0 0", "2 1 2 3 | 2"],
        ],
      },
      {
        title: "TCP 发送窗口取小（min(rwnd, cwnd)）与可发字节数",
        question: "若 rwnd=6000B、cwnd=8000B，已发未确认区间 [1000, 3500)，发送方此刻还能立即发多少字节？",
        right: "3500",
        wrong: "5500",
        anchor: "int swnd = rwnd < cwnd ? rwnd : cwnd;",
        why: "发送窗口同时受接收方流量控制 rwnd 与网络拥塞控制 cwnd 约束，即 swnd = min(rwnd, cwnd)；扣除在途字节 inFlight = nextSeq - sendBase 即得剩余可用发送额度。",
        task: "输入窗口收缩边界 2000 5000 1000 3500，确认在途字节超过 swnd 时可发字节钳位为 0。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    int rwnd, cwnd, sendBase, nextSeq;
    if (scanf("%d%d%d%d", &rwnd, &cwnd, &sendBase, &nextSeq) != 4) return 1;
    int swnd = rwnd < cwnd ? rwnd : cwnd;
    int inFlight = nextSeq - sendBase;
    if (inFlight < 0) inFlight = 0;
    int canSend = swnd - inFlight;
    if (canSend < 0) canSend = 0;
    printf("%d %d %d", swnd, inFlight, canSend);
    return 0;
}
`,
        cases: [
          ["6000 8000 1000 3500", "6000 2500 3500"],
          ["10000 4000 2000 5000", "4000 3000 1000"],
          ["2000 5000 1000 3500", "2000 2500 0"],
        ],
      },
      {
        title: "HTTP/1.0 非持久与 HTTP/1.1 持久/流水线 RTT 对比",
        question: "下载 1 个含 5 张内嵌图片的网页（忽略传输时延），HTTP/1.0 非持久、HTTP/1.1 非流水持久、流水线持久分别耗时几个 RTT？",
        right: "12 7 3",
        wrong: "10 6 2",
        anchor: "int pipe = k > 0 ? 3 : 2;",
        why: "基础 HTML 与 k 个对象共 1+k 个资源：非持久每对象建一次 TCP 耗 2*(1+k) RTT；非流水持久共用 1 次建连耗 1+1+k RTT；流水线持久只需 1(TCP)+1(HTML)+1(批量对象)=3 RTT。",
        task: "将内嵌对象数 k 改为 0（纯静态网页），确认三种模式耗时均为 2 RTT。",
        word: "printf",
        code: String.raw`#include <stdio.h>

int main(void) {
    int k;
    if (scanf("%d", &k) != 1 || k < 0) return 1;
    int nonPersist = 2 * (1 + k);
    int persistNonPipe = 2 + k;
    int pipe = k > 0 ? 3 : 2;
    printf("%d %d %d", nonPersist, persistNonPipe, pipe);
    return 0;
}
`,
        cases: [
          ["5", "12 7 3"],
          ["10", "22 12 3"],
          ["0", "2 2 2"],
        ],
      },
    ],
  },
];
