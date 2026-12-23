export default [
  {
    "id": "c-start",
    "title": "程序入口与输出",
    "word": "int",
    "q": "程序会先显示哪一行？",
    "right": "你好",
    "wrong": "408",
    "anchor": "puts(\"你好\")",
    "why": "main 是程序入口。花括号里的语句从上往下执行，puts 每次输出一行。",
    "task": "交换两条 puts 的位置，看看输出顺序。",
    "code": "#include <stdio.h>\n\n\nint main(void) {\n    puts(\"你好\");\n    puts(\"408\");\n    return 0;\n}\n",
    "language": "c",
    "cases": [
      [
        "",
        "你好\n408"
      ]
    ]
  },
  {
    "id": "c-read",
    "title": "变量与输入",
    "word": "scanf",
    "q": "输入 6，再加 2，输出是多少？",
    "right": "8",
    "wrong": "62",
    "anchor": "scanf",
    "why": "int n 定义一个整数，&n 是它的地址。scanf 写入数值，printf 用 %d 显示整数。",
    "task": "输入 −2（键入 -2），检查输出是否为 0。",
    "code": "#include <stdio.h>\n\n\nint main(void) {\n    int n;\n    if (scanf(\"%d\", &n) != 1) return 1;\n    printf(\"%d\", n + 2);\n    return 0;\n}\n",
    "language": "c",
    "cases": [
      [
        "6",
        "8"
      ],
      [
        "-2",
        "0"
      ]
    ]
  },
  {
    "id": "c-if",
    "title": "分支与取余",
    "word": "if",
    "q": "7 除以 2 的余数是几？",
    "right": "1",
    "wrong": "3",
    "anchor": "n % 2",
    "why": "% 求余数。余数是 0 就执行 if，否则走 else。",
    "task": "把输入换成 0，看看它属于哪一类。",
    "code": "#include <stdio.h>\n\n\nint main(void) {\n    int n;\n    if (scanf(\"%d\", &n) != 1) return 1;\n    if (n % 2 == 0) puts(\"偶数\");\n    else puts(\"奇数\");\n    return 0;\n}\n",
    "language": "c",
    "cases": [
      [
        "7",
        "奇数"
      ],
      [
        "0",
        "偶数"
      ]
    ]
  },
  {
    "id": "c-for",
    "title": "循环与累加",
    "word": "for",
    "q": "从 1 加到 4，最后的和是多少？",
    "right": "10",
    "wrong": "6",
    "anchor": "sum +=",
    "why": "i 从 1 开始，每轮累加一次再加 1。<= 让最后一轮也算上 n。",
    "task": "把 <= 改成 <，再用 4 运行。",
    "code": "#include <stdio.h>\n\n\nint main(void) {\n    int n, sum = 0;\n    if (scanf(\"%d\", &n) != 1 || n < 0 || n > 1000) return 1;\n    for (int i = 1; i <= n; ++i) {\n        sum += i;\n    }\n    printf(\"%d\", sum);\n    return 0;\n}\n",
    "language": "c",
    "cases": [
      [
        "4",
        "10"
      ],
      [
        "0",
        "0"
      ]
    ]
  },
  {
    "id": "c-array",
    "title": "数组与下标",
    "word": "int",
    "q": "数组是 3、5、8。a[1] 是多少？",
    "right": "5",
    "wrong": "3",
    "anchor": "a[index]",
    "why": "下标从 0 开始。三个元素对应 0、1、2，访问前先检查范围。",
    "task": "输入 3，观察越界保护。",
    "code": "#include <stdio.h>\n\n\nint main(void) {\n    int a[] = {3, 5, 8};\n    int index;\n    if (scanf(\"%d\", &index) != 1) return 1;\n    if (index >= 0 && index < 3) printf(\"%d\", a[index]);\n    else puts(\"越界\");\n    return 0;\n}\n",
    "language": "c",
    "cases": [
      [
        "1",
        "5"
      ],
      [
        "3",
        "越界"
      ]
    ]
  },
  {
    "id": "c-string",
    "title": "字符与字符串",
    "word": "while",
    "q": "cat 有几个字母？",
    "right": "3",
    "wrong": "4",
    "anchor": "s[i] != '\\0'",
    "why": "char 数组末尾的空字符标记结束。遇到它就停止，长度不包括它。",
    "task": "输入 apple，试着预测循环次数。",
    "code": "#include <stdio.h>\n\n\nint main(void) {\n    char s[32];\n    if (scanf(\"%31s\", s) != 1) return 1;\n    int i = 0;\n    while (s[i] != '\\0') ++i;\n    printf(\"%d\", i);\n    return 0;\n}\n",
    "language": "c",
    "cases": [
      [
        "cat",
        "3"
      ],
      [
        "apple",
        "5"
      ]
    ]
  },
  {
    "id": "c-fn",
    "title": "函数与返回值",
    "word": "return",
    "q": "square(4) 返回什么？",
    "right": "16",
    "wrong": "8",
    "anchor": "return x * x",
    "why": "实参的值复制给形参 x，return 把结果送回调用的位置。",
    "task": "把函数改成计算三次方，再输入 3。",
    "code": "#include <stdio.h>\nint square(int x) {\n    return x * x;\n}\n\nint main(void) {\n    int x;\n    if (scanf(\"%d\", &x) != 1 || x < -1000 || x > 1000) return 1;\n    printf(\"%d\", square(x));\n    return 0;\n}\n",
    "language": "c",
    "cases": [
      [
        "4",
        "16"
      ],
      [
        "-3",
        "9"
      ]
    ]
  },
  {
    "id": "c-address",
    "title": "指针与地址传递",
    "word": "void",
    "q": "把 n 的地址交给 addOne，原来的 4 会变成几？",
    "right": "5",
    "wrong": "4",
    "anchor": "*p += 1",
    "why": "&n 取得地址。p 保存地址，*p 访问这块地址里的整数。",
    "task": "把加 1 改成加 2，再观察 n。",
    "code": "#include <stdio.h>\nvoid addOne(int *p) {\n    *p += 1;\n}\n\nint main(void) {\n    int n = 4;\n    addOne(&n);\n    printf(\"%d\", n);\n    return 0;\n}\n",
    "language": "c",
    "cases": [
      [
        "",
        "5"
      ]
    ]
  },
  {
    "id": "c-struct",
    "title": "结构体与成员",
    "word": "struct",
    "q": "p 指向坐标 (3, 7)，p->y 读到几？",
    "right": "7",
    "wrong": "3",
    "anchor": "p->y",
    "why": "struct 把多个字段放在一起。指针用 -> 访问字段，普通对象用点号。",
    "task": "把 p->y 换成 point.x，观察输出。",
    "code": "#include <stdio.h>\nstruct Point {\n    int x;\n    int y;\n};\n\nint main(void) {\n    struct Point point = {3, 7};\n    struct Point *p = &point;\n    printf(\"%d\", p->y);\n    return 0;\n}\n",
    "language": "c",
    "cases": [
      [
        "",
        "7"
      ]
    ]
  },
  {
    "id": "c-memory",
    "title": "动态内存与释放",
    "word": "malloc",
    "q": "申请 n 个整数时，需要多少字节？",
    "right": "n × sizeof(int)",
    "wrong": "n",
    "anchor": "malloc(",
    "why": "先申请空间并检查是否成功，再写入。free 放在最后一次读取之后。",
    "task": "输入 1，确认第一个元素也能当最后一个。",
    "code": "#include <stdio.h>\n#include <stdlib.h>\n\nint main(void) {\n    int n;\n    if (scanf(\"%d\", &n) != 1 || n < 1 || n > 1000) return 1;\n    int *a = (int*)malloc(n * sizeof(int));\n    if (!a) return 1;\n    for (int i = 0; i < n; ++i) a[i] = i + 1;\n    printf(\"%d\", a[n - 1]);\n    free(a);\n    return 0;\n}\n",
    "language": "c",
    "cases": [
      [
        "4",
        "4"
      ],
      [
        "1",
        "1"
      ]
    ]
  },
  {
    "id": "cpp-ref",
    "title": "引用与输入输出",
    "word": "cin",
    "q": "n 是 5，按引用翻倍后 n 是几？",
    "right": "10",
    "wrong": "5",
    "anchor": "int &x",
    "why": "引用是原变量的另一个名字。cin 读入，cout 输出，修改 x 会直接改变 n。",
    "task": "删掉形参里的 & 再运行，比较两次输出。",
    "code": "#include <iostream>\nusing namespace std;\nvoid twice(int &x) {\n    x *= 2;\n}\n\nint main(void) {\n    int n;\n    if (!(cin >> n) || n < -10000 || n > 10000) return 1;\n    twice(n);\n    cout << n;\n    return 0;\n}\n",
    "language": "cpp",
    "cases": [
      [
        "5",
        "10"
      ],
      [
        "-2",
        "-4"
      ]
    ]
  }
] as const;