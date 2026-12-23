// Four additional, independent exercises for each unit. IDs match curriculum.ts.
export default {
  "cpp-ref": [
    {
      title: "引用是别名",
      inputs: ["3 8", "-2 1"],
      outputs: ["11", "-1"],
      wrong: "3",
      why: "引用绑定到 a 后，对它累加就是对 a 累加。",
      hint: "输入两个绝对值不超过 1000 的整数。",
      anchor: "x += b;",
      code: String.raw`#include <iostream>
using namespace std;

int main(void) {
    int a, b;
    if (!(cin >> a >> b) || a < -1000 || a > 1000 || b < -1000 || b > 1000)
        return 1;
    int &x = a;
    // 关键一步
    x += b;
    cout << a;
    return 0;
}`,
    },
    {
      title: "按引用排好两个数",
      inputs: ["3 8", "-2 1"],
      outputs: ["8 3", "1 -2"],
      wrong: "3 8",
      why: "形参带引用符，交换后主函数也能看到改变。",
      hint: "输入两个绝对值不超过 1000 的整数。",
      anchor: "if (x < y)",
      code: String.raw`#include <iostream>
#include <utility>
using namespace std;
void order(int &x, int &y) {
    // 关键一步
    if (x < y)
        swap(x, y);
}
int main(void) {
    int a, b;
    if (!(cin >> a >> b) || a < -1000 || a > 1000 || b < -1000 || b > 1000)
        return 1;
    order(a, b);
    cout << a << " " << b;
    return 0;
}`,
    },
    {
      title: "引用赋值会重新绑定吗",
      inputs: ["3 8", "-2 1"],
      outputs: ["9 8", "2 1"],
      wrong: "3 9",
      why: "给引用赋值只改所指对象。后面加一仍在修改 a。",
      hint: "输入两个绝对值不超过 1000 的整数。",
      anchor: "r = b;",
      code: String.raw`#include <iostream>
using namespace std;

int main(void) {
    int a, b;
    if (!(cin >> a >> b) || a < -1000 || a > 1000 || b < -1000 || b > 1000)
        return 1;
    int &r = a;
    // 关键一步
    r = b;
    ++r;
    cout << a << " " << b;
    return 0;
}`,
    },
    {
      title: "值和引用混合传递",
      inputs: ["3 8", "-2 1"],
      outputs: ["3 11", "-2 -1"],
      wrong: "6 11",
      why: "x 得到副本，y 指向调用者的 b，因此只有 b 改变。",
      hint: "输入两个绝对值不超过 1000 的整数。",
      anchor: "y += x;",
      code: String.raw`#include <iostream>
using namespace std;
void adjust(int x, int &y) {
    // 关键一步
    y += x;
    x *= 2;
}
int main(void) {
    int a, b;
    if (!(cin >> a >> b) || a < -1000 || a > 1000 || b < -1000 || b > 1000)
        return 1;
    adjust(a, b);
    cout << a << " " << b;
    return 0;
}`,
    },
  ],
  "cpp-vector": [
    {
      title: "删除末项后的长度",
      inputs: ["4 3 5 2 9", "1 7"],
      outputs: ["3", "0"],
      wrong: "4",
      why: "pop_back 删除最后一个元素。删除后即使为空也能读取 size。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。",
      anchor: "a.pop_back();",
      code: String.raw`#include <iostream>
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
    // 关键一步
    a.pop_back();
    cout << a.size();
    return 0;
}`,
    },
    {
      title: "在开头插入首尾和",
      inputs: ["4 3 5 2 9", "1 7"],
      outputs: ["12", "14"],
      wrong: "9",
      why: "先计算首尾和，再插到 begin 指向的位置。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。",
      anchor: "a.insert(a.begin(), value);",
      code: String.raw`#include <iostream>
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
    int value = a.front() + a.back();
    // 关键一步
    a.insert(a.begin(), value);
    cout << a.front();
    return 0;
}`,
    },
    {
      title: "缩短或补齐到三项",
      inputs: ["4 3 5 2 9", "1 7"],
      outputs: ["2", "0"],
      wrong: "0",
      why: "resize 变小时删去尾部，多出来的新元素才会填入指定值。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。",
      anchor: "a.resize(3, 0);",
      code: String.raw`#include <iostream>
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
    // 关键一步
    a.resize(3, 0);
    cout << a[2];
    return 0;
}`,
    },
    {
      title: "原地生成前缀和",
      inputs: ["4 3 5 2 9", "1 7"],
      outputs: ["19", "7"],
      wrong: "9",
      why: "从第二个位置起，每项加上前面的累计结果。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。",
      anchor: "for (int i = 1; i < n; i++)",
      code: String.raw`#include <iostream>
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
    // 关键一步
    for (int i = 1; i < n; i++)
        a[i] += a[i - 1];
    cout << a.back();
    return 0;
}`,
    },
  ],
  "cpp-string": [
    {
      title: "查找第一个 a 的位置",
      inputs: ["banana", "xyz"],
      outputs: ["1", "-1"],
      wrong: "2",
      why: "find 返回从零开始的下标，未找到时先判断 npos 再输出负一。",
      hint: "输入 2 到 60 个小写英文字母。",
      anchor: 'auto i = s.find("a");',
      code: String.raw`#include <iostream>
#include <string>
using namespace std;

int main(void) {
    string s;
    if (!(cin >> s) || s.size() > 60)
        return 1;
    // 关键一步
    auto i = s.find("a");
    if (i == string::npos)
        cout << -1;
    else
        cout << i;
    return 0;
}`,
    },
    {
      title: "移除首字符",
      inputs: ["banana", "xyz"],
      outputs: ["anana", "yz"],
      wrong: "banan",
      why: "erase 的两个参数是起点和删除长度。",
      hint: "输入 2 到 60 个小写英文字母。",
      anchor: "s.erase(0, 1);",
      code: String.raw`#include <iostream>
#include <string>
using namespace std;

int main(void) {
    string s;
    if (!(cin >> s) || s.size() > 60)
        return 1;
    // 关键一步
    s.erase(0, 1);
    cout << s;
    return 0;
}`,
    },
    {
      title: "末尾字符移到最前",
      inputs: ["banana", "xyz"],
      outputs: ["abanan", "zxy"],
      wrong: "ananab",
      why: "取末字符，再接上去掉末字符的前缀。",
      hint: "输入 2 到 60 个小写英文字母。",
      anchor: "cout << s.back() + s.substr(0, s.size() - 1);",
      code: String.raw`#include <iostream>
#include <string>
using namespace std;

int main(void) {
    string s;
    if (!(cin >> s) || s.size() > 60)
        return 1;
    // 关键一步
    cout << s.back() + s.substr(0, s.size() - 1);
    return 0;
}`,
    },
    {
      title: "统计不重叠的 an",
      inputs: ["banana", "xyz"],
      outputs: ["2", "0"],
      wrong: "3",
      why: "每次找到后跳过两个字符，避免再次找到同一个位置。",
      hint: "输入 2 到 60 个小写英文字母。",
      anchor: 'while ((i = s.find("an", i)) != string::npos) {',
      code: String.raw`#include <iostream>
#include <string>
using namespace std;

int main(void) {
    string s;
    if (!(cin >> s) || s.size() > 60)
        return 1;
    int total = 0;
    size_t i = 0;
    // 关键一步
    while ((i = s.find("an", i)) != string::npos) {
        total++;
        i += 2;
    }
    cout << total;
    return 0;
}`,
    },
  ],
  "cpp-stack": [
    {
      title: "弹一次后的栈顶",
      inputs: ["5 4 2 2 7 3", "2 6 6"],
      outputs: ["7", "6"],
      wrong: "3",
      why: "最后压入的数先被弹出。top 只读栈顶，不会弹出它。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。本组至少输入两个元素。",
      anchor: "s.pop();",
      code: String.raw`#include <iostream>
#include <stack>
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
    stack<int> s;
    if (n < 2)
        return 1;
    for (int x : a)
        s.push(x);
    // 关键一步
    s.pop();
    cout << s.top();
    return 0;
}`,
    },
    {
      title: "用栈逆序输出",
      inputs: ["5 4 2 2 7 3", "2 6 6"],
      outputs: ["3 7 2 2 4", "6 6"],
      wrong: "4 2 2 7 3",
      why: "按输入顺序入栈，再反复读取栈顶并弹出。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。本组至少输入两个元素。",
      anchor: "while (!s.empty()) {",
      code: String.raw`#include <iostream>
#include <stack>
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
    stack<int> s;
    for (int x : a)
        s.push(x);
    // 关键一步
    while (!s.empty()) {
        cout << s.top() << " ";
        s.pop();
    }
    return 0;
}`,
    },
    {
      title: "相邻相等成对消除后的长度",
      inputs: ["5 4 2 2 7 3", "2 6 6"],
      outputs: ["3", "0"],
      wrong: "4",
      why: "栈表示还没消除的前缀。新数等于栈顶就配成一对，否则压入。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。本组至少输入两个元素。",
      anchor: "if (!s.empty() && s.top() == x)",
      code: String.raw`#include <iostream>
#include <stack>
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
    stack<int> s;
    for (int x : a) {
        // 关键一步
        if (!s.empty() && s.top() == x)
            s.pop();
        else
            s.push(x);
    }
    cout << s.size();
    return 0;
}`,
    },
    {
      title: "弹一次后查询剩余最小值",
      inputs: ["5 4 2 2 7 3", "2 6 6"],
      outputs: ["2", "6"],
      wrong: "7",
      why: "每次入栈多记一个当前最小值。两个栈同步弹出即可恢复上一个最小值。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。本组至少输入两个元素。",
      anchor: "low.push(low.empty() ? x : min(x, low.top()));",
      code: String.raw`#include <algorithm>
#include <iostream>
#include <stack>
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
    stack<int> s;
    if (n < 2)
        return 1;
    stack<int> low;
    for (int x : a) {
        s.push(x);
        // 关键一步
        low.push(low.empty() ? x : min(x, low.top()));
    }
    s.pop();
    low.pop();
    cout << low.top();
    return 0;
}`,
    },
  ],
  "cpp-queue": [
    {
      title: "队首移动到队尾",
      inputs: ["4 5 8 3 9", "1 6"],
      outputs: ["8", "6"],
      wrong: "5",
      why: "先复制到队尾，再移除队首。只有一项时首尾不变。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。",
      anchor: "q.push(q.front());",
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
    for (int x : a)
        q.push(x);
    // 关键一步
    q.push(q.front());
    q.pop();
    cout << q.front();
    return 0;
}`,
    },
    {
      title: "读取队首和队尾",
      inputs: ["4 5 8 3 9", "1 6"],
      outputs: ["5 9", "6 6"],
      wrong: "9 5",
      why: "front 读最早加入的元素，back 读最后加入的元素。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。",
      anchor: 'cout << q.front() << " " << q.back();',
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
    for (int x : a)
        q.push(x);
    // 关键一步
    cout << q.front() << " " << q.back();
    return 0;
}`,
    },
    {
      title: "轮流报数，每隔一人出队",
      inputs: ["4 5 8 3 9", "1 6"],
      outputs: ["5", "6"],
      wrong: "9",
      why: "第一人排到末尾，第二人出队。反复处理到只剩一个人。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。",
      anchor: "while (q.size() > 1) {",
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
    for (int x : a)
        q.push(x);
    // 关键一步
    while (q.size() > 1) {
        q.push(q.front());
        q.pop();
        q.pop();
    }
    cout << q.front();
    return 0;
}`,
    },
    {
      title: "队列中首个偶数",
      inputs: ["4 5 8 3 9", "1 6"],
      outputs: ["8", "6"],
      wrong: "9",
      why: "只移走开头的奇数，遇到偶数立即停止。全部移走时输出负一。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。",
      anchor: "while (!q.empty() && q.front() % 2 != 0)",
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
    for (int x : a)
        q.push(x);
    // 关键一步
    while (!q.empty() && q.front() % 2 != 0)
        q.pop();
    cout << (q.empty() ? -1 : q.front());
    return 0;
}`,
    },
  ],
  "cpp-priority": [
    {
      title: "小根堆的堆顶",
      inputs: ["4 5 2 9 3", "2 4 4"],
      outputs: ["2", "4"],
      wrong: "9",
      why: "使用 greater 后，最小的数会成为堆顶。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。本组至少两项，均为正数。",
      anchor: "priority_queue<int, vector<int>, greater<int>> q;",
      code: String.raw`#include <functional>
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
    // 关键一步
    priority_queue<int, vector<int>, greater<int>> q;
    for (int x : a)
        q.push(x);
    cout << q.top();
    return 0;
}`,
    },
    {
      title: "保留重复的第二大值",
      inputs: ["4 5 2 9 3", "2 4 4"],
      outputs: ["5", "4"],
      wrong: "3",
      why: "弹掉最大的一项，新的堆顶就是计入重复后的第二大值。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。本组至少两项，均为正数。",
      anchor: "q.pop();",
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
    if (n < 2)
        return 1;
    priority_queue<int> q;
    for (int x : a)
        q.push(x);
    // 关键一步
    q.pop();
    cout << q.top();
    return 0;
}`,
    },
    {
      title: "取最小两项之和",
      inputs: ["4 5 2 9 3", "2 4 4"],
      outputs: ["5", "8"],
      wrong: "14",
      why: "先保存最小值再弹出，新的堆顶给出第二小的值。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。本组至少两项，均为正数。",
      anchor: "q.pop();",
      code: String.raw`#include <functional>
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
    if (n < 2)
        return 1;
    priority_queue<int, vector<int>, greater<int>> q;
    for (int x : a)
        q.push(x);
    int x = q.top();
    // 关键一步
    q.pop();
    cout << x + q.top();
    return 0;
}`,
    },
    {
      title: "合并果堆的最小总代价",
      inputs: ["4 5 2 9 3", "2 4 4"],
      outputs: ["34", "8"],
      wrong: "19",
      why: "每次合并两堆最轻的果子，代价计入总和后再放回合并堆。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。本组至少两项，均为正数。",
      anchor: "cost += x + y;",
      code: String.raw`#include <functional>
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
    priority_queue<int, vector<int>, greater<int>> q;
    for (int x : a)
        q.push(x);
    int cost = 0;
    while (q.size() > 1) {
        int x = q.top();
        q.pop();
        int y = q.top();
        q.pop();
        // 关键一步
        cost += x + y;
        q.push(x + y);
    }
    cout << cost;
    return 0;
}`,
    },
  ],
  "cpp-sort": [
    {
      title: "升序中的中间项",
      inputs: ["5 4 2 7 2 1", "3 3 3 3"],
      outputs: ["2", "3"],
      wrong: "4",
      why: "奇数项升序后，正中间的下标是项数整除二。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。本组长度为奇数。",
      anchor: "cout << a[n / 2];",
      code: String.raw`#include <algorithm>
#include <iostream>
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
    sort(a.begin(), a.end());
    // 关键一步
    cout << a[n / 2];
    return 0;
}`,
    },
    {
      title: "排序后去重计数",
      inputs: ["5 4 2 7 2 1", "3 3 3 3"],
      outputs: ["4", "1"],
      wrong: "5",
      why: "先排序让重复值相邻。unique 返回新的逻辑末尾，再计算距离。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。本组长度为奇数。",
      anchor: "auto last = unique(a.begin(), a.end());",
      code: String.raw`#include <algorithm>
#include <iostream>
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
    sort(a.begin(), a.end());
    // 关键一步
    auto last = unique(a.begin(), a.end());
    cout << last - a.begin();
    return 0;
}`,
    },
    {
      title: "奇数在前，组内升序",
      inputs: ["5 4 2 7 2 1", "3 3 3 3"],
      outputs: ["1 7 2 2 4", "3 3 3"],
      wrong: "1 2 2 4 7",
      why: "先比较是否为奇数，奇偶相同再按值升序。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。本组长度为奇数。",
      anchor: "return p != q ? p : x < y;",
      code: String.raw`#include <algorithm>
#include <iostream>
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
    sort(a.begin(), a.end(), [](int x, int y) {
        bool p = x % 2 != 0, q = y % 2 != 0;
        // 关键一步
        return p != q ? p : x < y;
    });
    for (int x : a)
        cout << x << " ";
    return 0;
}`,
    },
    {
      title: "稳定地把偶数放在前面",
      inputs: ["5 4 2 7 2 1", "3 3 3 3"],
      outputs: ["4 2 2 7 1", "3 3 3"],
      wrong: "2 2 4 1 7",
      why: "只比较奇偶性。stable_sort 会保留组内原来的先后顺序。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。本组长度为奇数。",
      anchor: "stable_sort(a.begin(), a.end(),",
      code: String.raw`#include <algorithm>
#include <iostream>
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
    // 关键一步
    stable_sort(a.begin(), a.end(),
                [](int x, int y) { return (x % 2 != 0) < (y % 2 != 0); });
    for (int x : a)
        cout << x << " ";
    return 0;
}`,
    },
  ],
};
