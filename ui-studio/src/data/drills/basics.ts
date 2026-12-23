// Four additional, independent exercises for each unit. IDs match curriculum.ts.
export default {
  "c-start": [
    {
      title: "拼接两段输出",
      inputs: ["8", "0"],
      outputs: ["408", "400"],
      wrong: "40 8",
      why: "printf 不会自动换行，连续两次输出就会连在一起。",
      hint: "输入 0 到 99 的一个整数。",
      anchor: 'printf("%d", n);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 99)
        return 1;
    printf("40");
    // 关键一步
    printf("%d", n);
    return 0;
}`,
    },
    {
      title: "给编号补零",
      inputs: ["8", "0"],
      outputs: ["008", "000"],
      wrong: "800",
      why: "%03d 指定最少三位，空位从左边用零填满。",
      hint: "输入 0 到 99 的一个整数。",
      anchor: 'printf("%03d", n);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 99)
        return 1;
    // 关键一步
    printf("%03d", n);
    return 0;
}`,
    },
    {
      title: "输出百分号",
      inputs: ["8", "0"],
      outputs: ["8%", "0%"],
      wrong: "8%%",
      why: "格式串里两个连续的百分号才会打印一个百分号。",
      hint: "输入 0 到 99 的一个整数。",
      anchor: 'printf("%d%%", n);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 99)
        return 1;
    // 关键一步
    printf("%d%%", n);
    return 0;
}`,
    },
    {
      title: "区分算式和文字",
      inputs: ["8", "0"],
      outputs: ["8+1=9", "0+1=1"],
      wrong: "8+1=81",
      why: "引号内的加号直接显示，参数里的加号先做加法再输出。",
      hint: "输入 0 到 99 的一个整数。",
      anchor: 'printf("%d+1=%d", n, n + 1);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 99)
        return 1;
    // 关键一步
    printf("%d+1=%d", n, n + 1);
    return 0;
}`,
    },
  ],
  "c-read": [
    {
      title: "两数之差",
      inputs: ["17 5", "4 9"],
      outputs: ["12", "-5"],
      wrong: "-12",
      why: "减号两边的顺序不能交换。第二个数更大时结果为负。",
      hint: "输入两个整数 a、b，绝对值不超过 1000，b 非零。",
      anchor: "int difference = a - b;",
      code: String.raw`#include <stdio.h>

int main(void) {
    int a, b;
    if (scanf("%d%d", &a, &b) != 2 || a < -1000 || a > 1000 || b < -1000 ||
        b > 1000)
        return 1;
    // 关键一步
    int difference = a - b;
    printf("%d", difference);
    return 0;
}`,
    },
    {
      title: "整除与余数",
      inputs: ["17 5", "4 9"],
      outputs: ["3 2", "0 4"],
      wrong: "3 5",
      why: "整数商只保留整数部分，余数等于被除数减去商乘除数。",
      hint: "输入两个整数 a、b，绝对值不超过 1000，b 非零。",
      anchor: 'printf("%d %d", a / b, a % b);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int a, b;
    if (scanf("%d%d", &a, &b) != 2 || a < -1000 || a > 1000 || b < -1000 ||
        b > 1000)
        return 1;
    if (!b)
        return 1;
    // 关键一步
    printf("%d %d", a / b, a % b);
    return 0;
}`,
    },
    {
      title: "借助临时变量交换",
      inputs: ["17 5", "4 9"],
      outputs: ["5 17", "9 4"],
      wrong: "5 5",
      why: "先保存 a，再覆盖 a。最后一步用保存的值恢复原来的 a。",
      hint: "输入两个整数 a、b，绝对值不超过 1000，b 非零。",
      anchor: "int saved = a;",
      code: String.raw`#include <stdio.h>

int main(void) {
    int a, b;
    if (scanf("%d%d", &a, &b) != 2 || a < -1000 || a > 1000 || b < -1000 ||
        b > 1000)
        return 1;
    // 关键一步
    int saved = a;
    a = b;
    b = saved;
    printf("%d %d", a, b);
    return 0;
}`,
    },
    {
      title: "平均值保留一位小数",
      inputs: ["17 5", "4 9"],
      outputs: ["11.0", "6.5"],
      wrong: "11",
      why: "除以 2.0 会进行浮点除法，%.1f 保留一位小数。",
      hint: "输入两个整数 a、b，绝对值不超过 1000，b 非零。",
      anchor: "double mean = (a + b) / 2.0;",
      code: String.raw`#include <stdio.h>

int main(void) {
    int a, b;
    if (scanf("%d%d", &a, &b) != 2 || a < -1000 || a > 1000 || b < -1000 ||
        b > 1000)
        return 1;
    // 关键一步
    double mean = (a + b) / 2.0;
    printf("%.1f", mean);
    return 0;
}`,
    },
  ],
  "c-if": [
    {
      title: "能否同时整除 3 和 4",
      inputs: ["12", "25"],
      outputs: ["YES", "NO"],
      wrong: "NO",
      why: "两个余数必须同时为零。只满足一个条件不能通过。",
      hint: "输入 1 到 100 的整数 n。",
      anchor: "if (n % 3 == 0 && n % 4 == 0)",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 100)
        return 1;
    // 关键一步
    if (n % 3 == 0 && n % 4 == 0)
        puts("YES");
    else
        puts("NO");
    return 0;
}`,
    },
    {
      title: "按十位分组",
      inputs: ["12", "25"],
      outputs: ["1", "2"],
      wrong: "2",
      why: "先整除 10 去掉个位，再取余 10 就得到十位。",
      hint: "输入 1 到 100 的整数 n。",
      anchor: 'printf("%d", n / 10 % 10);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 100)
        return 1;
    // 关键一步
    printf("%d", n / 10 % 10);
    return 0;
}`,
    },
    {
      title: "按件计价，满 20 件打折",
      inputs: ["12", "25"],
      outputs: ["36", "50"],
      wrong: "24",
      why: "每件原价 3，件数达到 20 时整单改为每件 2。等号属于优惠区。",
      hint: "输入 1 到 100 的整数 n。",
      anchor: "int price = n >= 20 ? 2 : 3;",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 100)
        return 1;
    // 关键一步
    int price = n >= 20 ? 2 : 3;
    printf("%d", price * n);
    return 0;
}`,
    },
    {
      title: "三个窗口轮流叫号",
      inputs: ["12", "25"],
      outputs: ["3", "1"],
      wrong: "1",
      why: "号码从 1 开始。先减一得到从零开始的轮次，取余后再加一。",
      hint: "输入 1 到 100 的整数 n。",
      anchor: 'printf("%d", (n - 1) % 3 + 1);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 100)
        return 1;
    if (n == 0)
        return 1;
    // 关键一步
    printf("%d", (n - 1) % 3 + 1);
    return 0;
}`,
    },
  ],
  "c-for": [
    {
      title: "只累加奇数",
      inputs: ["5", "1"],
      outputs: ["9", "1"],
      wrong: "15",
      why: "从 1 开始每次加 2，依次访问 1、3、5。",
      hint: "输入 1 到 12 的整数 n。",
      anchor: "for (int i = 1; i <= n; i += 2)",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 100)
        return 1;
    int sum = 0;
    // 关键一步
    for (int i = 1; i <= n; i += 2)
        sum += i;
    printf("%d", sum);
    return 0;
}`,
    },
    {
      title: "阶乘",
      inputs: ["5", "1"],
      outputs: ["120", "1"],
      wrong: "24",
      why: "乘积从 1 开始。上界取等号才能乘上 n。",
      hint: "输入 1 到 12 的整数 n。",
      anchor: "for (int i = 2; i <= n; i++)",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 100)
        return 1;
    if (n > 12)
        return 1;
    int product = 1;
    // 关键一步
    for (int i = 2; i <= n; i++)
        product *= i;
    printf("%d", product);
    return 0;
}`,
    },
    {
      title: "不断减半直到为零",
      inputs: ["5", "1"],
      outputs: ["3", "1"],
      wrong: "2",
      why: "每轮先计数再整除 2，最后从 1 变成 0 也算一轮。",
      hint: "输入 1 到 12 的整数 n。",
      anchor: "while (n > 0) {",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 100)
        return 1;
    int steps = 0;
    // 关键一步
    while (n > 0) {
        n /= 2;
        steps++;
    }
    printf("%d", steps);
    return 0;
}`,
    },
    {
      title: "累加到首次达到目标",
      inputs: ["5", "1"],
      outputs: ["3", "1"],
      wrong: "4",
      why: "判断的是已经得到的和。达到目标的一轮执行后，循环立即结束。",
      hint: "输入 1 到 12 的整数 n。",
      anchor: "while (sum < n) {",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 100)
        return 1;
    int i = 0, sum = 0;
    // 关键一步
    while (sum < n) {
        i++;
        sum += i;
    }
    printf("%d", i);
    return 0;
}`,
    },
  ],
  "c-array": [
    {
      title: "首尾元素求和",
      inputs: ["5 4 9 2 9 1", "1 -3"],
      outputs: ["5", "-6"],
      wrong: "13",
      why: "最后一项下标是 n−1。只有一个数时，首尾指向同一项，要加两次。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。",
      anchor: 'printf("%d", a[0] + a[n - 1]);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    // 关键一步
    printf("%d", a[0] + a[n - 1]);
    return 0;
}`,
    },
    {
      title: "第一个最大值的下标",
      inputs: ["5 4 9 2 9 1", "1 -3"],
      outputs: ["1", "0"],
      wrong: "3",
      why: "下标从 0 开始。只在严格更大时更新，遇到并列项保留较早的位置。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。",
      anchor: "if (a[i] > a[best])",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    int best = 0;
    for (int i = 1; i < n; i++) {
        // 关键一步
        if (a[i] > a[best])
            best = i;
    }
    printf("%d", best);
    return 0;
}`,
    },
    {
      title: "逆序输出",
      inputs: ["5 4 9 2 9 1", "1 -3"],
      outputs: ["1 9 2 9 4", "-3"],
      wrong: "9 2 9 4 1",
      why: "从 n−1 递减到 0。循环变量用有符号类型才能在减到负数时停止。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。",
      anchor: "for (int i = n - 1; i >= 0; i--)",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    // 关键一步
    for (int i = n - 1; i >= 0; i--)
        printf("%d ", a[i]);
    return 0;
}`,
    },
    {
      title: "相邻上升的次数",
      inputs: ["5 4 9 2 9 1", "1 -3"],
      outputs: ["2", "0"],
      wrong: "3",
      why: "每对相邻元素比较一次。第一个元素没有前驱，所以从下标 1 开始。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。",
      anchor: "if (a[i] > a[i - 1])",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    int up = 0;
    for (int i = 1; i < n; i++) {
        // 关键一步
        if (a[i] > a[i - 1])
            up++;
    }
    printf("%d", up);
    return 0;
}`,
    },
  ],
  "c-string": [
    {
      title: "手数单词长度",
      inputs: ["aba48", "zz"],
      outputs: ["5", "2"],
      wrong: "6",
      why: "遍历到结束符就停止。结束符占空间，但不计入字符串长度。",
      hint: "输入一个不超过 63 个字符的英文或数字单词。",
      anchor: "while (s[i] != '\\0')",
      code: String.raw`#include <stdio.h>

int main(void) {
    char s[64];
    if (scanf("%63s", s) != 1)
        return 1;
    int i = 0;
    // 关键一步
    while (s[i] != '\0')
        i++;
    printf("%d", i);
    return 0;
}`,
    },
    {
      title: "数字字符求和",
      inputs: ["aba48", "zz"],
      outputs: ["12", "0"],
      wrong: "48",
      why: "字符减去字符 0 得到对应数值，只处理数字字符。",
      hint: "输入一个不超过 63 个字符的英文或数字单词。",
      anchor: "if (s[i] >= '0' && s[i] <= '9')",
      code: String.raw`#include <stdio.h>

int main(void) {
    char s[64];
    if (scanf("%63s", s) != 1)
        return 1;
    int sum = 0;
    for (int i = 0; s[i]; i++) {
        // 关键一步
        if (s[i] >= '0' && s[i] <= '9')
            sum += s[i] - '0';
    }
    printf("%d", sum);
    return 0;
}`,
    },
    {
      title: "首字符出现次数",
      inputs: ["aba48", "zz"],
      outputs: ["2", "2"],
      wrong: "1",
      why: "第一个字符自己也要计入，从下标零开始逐个判断。",
      hint: "输入一个不超过 63 个字符的英文或数字单词。",
      anchor: "if (s[i] == s[0])",
      code: String.raw`#include <stdio.h>

int main(void) {
    char s[64];
    if (scanf("%63s", s) != 1)
        return 1;
    int count = 0;
    for (int i = 0; s[i]; i++) {
        // 关键一步
        if (s[i] == s[0])
            count++;
    }
    printf("%d", count);
    return 0;
}`,
    },
    {
      title: "只保留第一个字符",
      inputs: ["aba48", "zz"],
      outputs: ["a", "z"],
      wrong: "aba48",
      why: "把第二个位置改成结束符后，输出函数就只读到第一个字符。",
      hint: "输入一个不超过 63 个字符的英文或数字单词。",
      anchor: "s[1] = '\\0';",
      code: String.raw`#include <stdio.h>

int main(void) {
    char s[64];
    if (scanf("%63s", s) != 1)
        return 1;
    // 关键一步
    s[1] = '\0';
    puts(s);
    return 0;
}`,
    },
  ],
  "c-fn": [
    {
      title: "返回较大值",
      inputs: ["6 4", "0 5"],
      outputs: ["6", "5"],
      wrong: "4",
      why: "return 把选中的数交回调用处，两数相等时返回哪一个都可以。",
      hint: "输入 0 到 1000 的两个整数，不同时为零。",
      anchor: "return x > y ? x : y;",
      code: String.raw`#include <stdio.h>
int larger(int x, int y) {
    // 关键一步
    return x > y ? x : y;
}
int main(void) {
    int a, b;
    if (scanf("%d%d", &a, &b) != 2 || a < -1000 || a > 1000 || b < -1000 ||
        b > 1000)
        return 1;
    printf("%d", larger(a, b));
    return 0;
}`,
    },
    {
      title: "计算平方和",
      inputs: ["6 4", "0 5"],
      outputs: ["52", "25"],
      wrong: "100",
      why: "两个参数分别调用函数求平方，最后才把两个返回值相加。",
      hint: "输入 0 到 1000 的两个整数，不同时为零。",
      anchor: 'printf("%d", square(a) + square(b));',
      code: String.raw`#include <stdio.h>
int square(int x) {
    return x * x;
}
int main(void) {
    int a, b;
    if (scanf("%d%d", &a, &b) != 2 || a < -1000 || a > 1000 || b < -1000 ||
        b > 1000)
        return 1;
    // 关键一步
    printf("%d", square(a) + square(b));
    return 0;
}`,
    },
    {
      title: "值传递能否改实参",
      inputs: ["6 4", "0 5"],
      outputs: ["6 7", "0 1"],
      wrong: "7 7",
      why: "函数只改自己的副本，调用处的 a 仍是原值。",
      hint: "输入 0 到 1000 的两个整数，不同时为零。",
      anchor: "x++;",
      code: String.raw`#include <stdio.h>
int next(int x) {
    // 关键一步
    x++;
    return x;
}
int main(void) {
    int a, b;
    if (scanf("%d%d", &a, &b) != 2 || a < -1000 || a > 1000 || b < -1000 ||
        b > 1000)
        return 1;
    printf("%d %d", a, next(a));
    return 0;
}`,
    },
    {
      title: "递归求最大公约数",
      inputs: ["6 4", "0 5"],
      outputs: ["2", "5"],
      wrong: "4",
      why: "第二个参数非零时把问题缩小成 b 和余数的最大公约数。余数为零时停止。",
      hint: "输入 0 到 1000 的两个整数，不同时为零。",
      anchor: "return gcd(y, x % y);",
      code: String.raw`#include <stdio.h>
int gcd(int x, int y) {
    if (y == 0)
        return x;
    // 关键一步
    return gcd(y, x % y);
}
int main(void) {
    int a, b;
    if (scanf("%d%d", &a, &b) != 2 || a < -1000 || a > 1000 || b < -1000 ||
        b > 1000)
        return 1;
    printf("%d", gcd(a, b));
    return 0;
}`,
    },
  ],
  "c-address": [
    {
      title: "解引用修改原变量",
      inputs: ["3 7", "5 5"],
      outputs: ["10", "10"],
      wrong: "3",
      why: "指针 p 保存 a 的地址，写入 *p 就是写入 a。",
      hint: "输入两个整数 a 和 b，绝对值不超过 1000。",
      anchor: "*p += b;",
      code: String.raw`#include <stdio.h>

int main(void) {
    int a, b;
    if (scanf("%d%d", &a, &b) != 2 || a < -1000 || a > 1000 || b < -1000 ||
        b > 1000)
        return 1;
    int *p = &a;
    // 关键一步
    *p += b;
    printf("%d", a);
    return 0;
}`,
    },
    {
      title: "指针参数交换",
      inputs: ["3 7", "5 5"],
      outputs: ["7 3", "5 5"],
      wrong: "3 7",
      why: "临时值保存原来的内容，交换的是两个地址上的整数。",
      hint: "输入两个整数 a 和 b，绝对值不超过 1000。",
      anchor: "*x = *y;",
      code: String.raw`#include <stdio.h>
void swap(int *x, int *y) {
    int t = *x;
    // 关键一步
    *x = *y;
    *y = t;
}
int main(void) {
    int a, b;
    if (scanf("%d%d", &a, &b) != 2 || a < -1000 || a > 1000 || b < -1000 ||
        b > 1000)
        return 1;
    swap(&a, &b);
    printf("%d %d", a, b);
    return 0;
}`,
    },
    {
      title: "两个指针指向同一变量",
      inputs: ["3 7", "5 5"],
      outputs: ["14", "10"],
      wrong: "10",
      why: "p、q 指向同一地址，后一次乘法会用到前一次写入的值。",
      hint: "输入两个整数 a 和 b，绝对值不超过 1000。",
      anchor: "*q *= 2;",
      code: String.raw`#include <stdio.h>

int main(void) {
    int a, b;
    if (scanf("%d%d", &a, &b) != 2 || a < -1000 || a > 1000 || b < -1000 ||
        b > 1000)
        return 1;
    int *p = &a, *q = p;
    *p = b;
    // 关键一步
    *q *= 2;
    printf("%d", a);
    return 0;
}`,
    },
    {
      title: "用地址返回和与差",
      inputs: ["3 7", "5 5"],
      outputs: ["10 -4", "10 0"],
      wrong: "10 4",
      why: "把两个结果分别写到调用者提供的地址中，就能一次得到两个结果。",
      hint: "输入两个整数 a 和 b，绝对值不超过 1000。",
      anchor: "*diff = x - y;",
      code: String.raw`#include <stdio.h>
void calc(int x, int y, int *sum, int *diff) {
    *sum = x + y;
    // 关键一步
    *diff = x - y;
}
int main(void) {
    int a, b;
    if (scanf("%d%d", &a, &b) != 2 || a < -1000 || a > 1000 || b < -1000 ||
        b > 1000)
        return 1;
    int sum, diff;
    calc(a, b, &sum, &diff);
    printf("%d %d", sum, diff);
    return 0;
}`,
    },
  ],
  "c-struct": [
    {
      title: "点到原点的距离平方",
      inputs: ["3 4", "0 2"],
      outputs: ["25", "4"],
      wrong: "7",
      why: "用点号访问横坐标和纵坐标，各自平方后相加。",
      hint: "输入点的两个整数坐标，绝对值不超过 1000。",
      anchor: 'printf("%d", p.x * p.x + p.y * p.y);',
      code: String.raw`#include <stdio.h>
typedef struct {
    int x, y;
} Point;
int main(void) {
    int a, b;
    if (scanf("%d%d", &a, &b) != 2 || a < -1000 || a > 1000 || b < -1000 ||
        b > 1000)
        return 1;
    Point p = {a, b};
    // 关键一步
    printf("%d", p.x * p.x + p.y * p.y);
    return 0;
}`,
    },
    {
      title: "拷贝后平移副本",
      inputs: ["3 4", "0 2"],
      outputs: ["3 5", "0 2"],
      wrong: "5 5",
      why: "两个整型成员被逐值复制，改变副本不会改动原点。",
      hint: "输入点的两个整数坐标，绝对值不超过 1000。",
      anchor: "q.x += 2;",
      code: String.raw`#include <stdio.h>
typedef struct {
    int x, y;
} Point;
int main(void) {
    int a, b;
    if (scanf("%d%d", &a, &b) != 2 || a < -1000 || a > 1000 || b < -1000 ||
        b > 1000)
        return 1;
    Point p = {a, b};
    Point q = p;
    // 关键一步
    q.x += 2;
    printf("%d %d", p.x, q.x);
    return 0;
}`,
    },
    {
      title: "通过箭头修改纵坐标",
      inputs: ["3 4", "0 2"],
      outputs: ["7", "2"],
      wrong: "4",
      why: "指针指向结构体时用箭头访问成员。修改会反映在原来的点上。",
      hint: "输入点的两个整数坐标，绝对值不超过 1000。",
      anchor: "ptr->y += ptr->x;",
      code: String.raw`#include <stdio.h>
typedef struct {
    int x, y;
} Point;
int main(void) {
    int a, b;
    if (scanf("%d%d", &a, &b) != 2 || a < -1000 || a > 1000 || b < -1000 ||
        b > 1000)
        return 1;
    Point p = {a, b};
    Point *ptr = &p;
    // 关键一步
    ptr->y += ptr->x;
    printf("%d", p.y);
    return 0;
}`,
    },
    {
      title: "结构体函数返回镜像点",
      inputs: ["3 4", "0 2"],
      outputs: ["4 3", "2 0"],
      wrong: "-3 -4",
      why: "沿直线 y=x 镜像，横纵坐标互换。按值返回一整个点。",
      hint: "输入点的两个整数坐标，绝对值不超过 1000。",
      anchor: "Point out = {x.y, x.x};",
      code: String.raw`#include <stdio.h>
typedef struct {
    int x, y;
} Point;
Point mirror(Point x) {
    // 关键一步
    Point out = {x.y, x.x};
    return out;
}
int main(void) {
    int a, b;
    if (scanf("%d%d", &a, &b) != 2 || a < -1000 || a > 1000 || b < -1000 ||
        b > 1000)
        return 1;
    Point p = {a, b};
    Point q = mirror(p);
    printf("%d %d", q.x, q.y);
    return 0;
}`,
    },
  ],
  "c-memory": [
    {
      title: "申请整数并写入",
      inputs: ["4", "1"],
      outputs: ["16", "1"],
      wrong: "4",
      why: "按所指对象大小申请空间，检查成功后才能写，释放前先读取结果。",
      hint: "输入 1 到 100 的整数 n。",
      anchor: "int *p = (int *)malloc(sizeof *p);",
      code: String.raw`#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 100)
        return 1;
    if (n == 0)
        return 1;
    // 关键一步
    int *p = (int *)malloc(sizeof *p);
    if (!p)
        return 1;
    *p = n * n;
    printf("%d", *p);
    free(p);
    return 0;
}`,
    },
    {
      title: "零初始化的数组",
      inputs: ["4", "1"],
      outputs: ["1", "1"],
      wrong: "4",
      why: "calloc 让整型数组各项从零开始。这里只改最后一格。",
      hint: "输入 1 到 100 的整数 n。",
      anchor: "int *p = (int *)calloc(n, sizeof *p);",
      code: String.raw`#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 100)
        return 1;
    if (n == 0)
        return 1;
    // 关键一步
    int *p = (int *)calloc(n, sizeof *p);
    if (!p)
        return 1;
    p[n - 1]++;
    int sum = 0;
    for (int i = 0; i < n; i++)
        sum += p[i];
    printf("%d", sum);
    free(p);
    return 0;
}`,
    },
    {
      title: "动态保存前 n 个奇数",
      inputs: ["4", "1"],
      outputs: ["7", "1"],
      wrong: "9",
      why: "从下标零开始，第 i 格填 2i+1，最后一格下标是 n−1。",
      hint: "输入 1 到 100 的整数 n。",
      anchor: "for (int i = 0; i < n; i++)",
      code: String.raw`#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 100)
        return 1;
    if (n == 0)
        return 1;
    int *p = (int *)malloc(n * sizeof *p);
    if (!p)
        return 1;
    // 关键一步
    for (int i = 0; i < n; i++)
        p[i] = 2 * i + 1;
    printf("%d", p[n - 1]);
    free(p);
    return 0;
}`,
    },
    {
      title: "扩容并保留首项",
      inputs: ["4", "1"],
      outputs: ["9", "3"],
      wrong: "5",
      why: "先用临时指针接收扩容结果。成功时保留旧元素，还要给新增位置赋值。",
      hint: "输入 1 到 100 的整数 n。",
      anchor: "int *q = (int *)realloc(p, 2 * sizeof *p);",
      code: String.raw`#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 100)
        return 1;
    if (n == 0)
        return 1;
    int *p = (int *)malloc(sizeof *p);
    if (!p)
        return 1;
    p[0] = n;
    // 关键一步
    int *q = (int *)realloc(p, 2 * sizeof *p);
    if (!q) {
        free(p);
        return 1;
    }
    p = q;
    p[1] = n + 1;
    printf("%d", p[0] + p[1]);
    free(p);
    return 0;
}`,
    },
  ],
};
