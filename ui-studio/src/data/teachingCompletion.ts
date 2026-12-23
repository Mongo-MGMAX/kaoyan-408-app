import {
  autocompletion,
  snippetCompletion,
  type CompletionContext,
} from "@codemirror/autocomplete";
import { syntaxTree } from "@codemirror/language";

// trigger, menu title, explanation, snippet. Numbered fields form a Tab path.
const common = [
  [
    "int",
    "int main(void)",
    "程序从这里开始，光标停在函数体里。",
    "int main(void) {\n\t#{1}\n\treturn 0;\n}#{0}",
  ],
  [
    "int",
    "int func(int x)",
    "定义接收整数、返回整数的函数。",
    "int #{1:func}(int #{2:x}) {\n\treturn #{3:x};\n}#{0}",
  ],
  [
    "int",
    "int x = 0",
    "给整数变量起名并设置初值。",
    "int #{1:x} = #{2:0};#{0}",
  ],
  [
    "void",
    "void func()",
    "定义只做事、不返回值的函数。",
    "void #{1:func}(#{2:void}) {\n\t#{3}\n}#{0}",
  ],
  [
    "for",
    "for 循环",
    "从 0 开始，重复执行 n 次。",
    "for (int i = 0; i < #{1:n}; ++i) {\n\t#{2}\n}#{0}",
  ],
  [
    "while",
    "while 循环",
    "条件成立就继续，记得更新条件。",
    "while (#{1:condition}) {\n\t#{2}\n}#{0}",
  ],
  [
    "if",
    "if 判断",
    "条件成立才执行花括号中的代码。",
    "if (#{1:condition}) {\n\t#{2}\n}#{0}",
  ],
  [
    "else",
    "else 分支",
    "接在 if 后面，处理其余情况。",
    "else {\n\t#{1}\n}#{0}",
  ],
  [
    "struct",
    "struct 结构体",
    "把同一个对象的属性放在一起。",
    "struct #{1:Node} {\n\t#{2:int data;}\n};#{0}",
  ],
  [
    "typedef",
    "typedef struct",
    "给结构体取一个简短的类型名。",
    "typedef struct {\n\t#{1:int data;}\n} #{2:Node};#{0}",
  ],
  [
    "printf",
    "printf 输出",
    "用 %d 输出整数，需包含 stdio.h。",
    'printf("#{1:%d}\\n", #{2:x});#{0}',
  ],
  [
    "scanf",
    "scanf 输入",
    "把读到的整数存入变量的地址。",
    'scanf("%d", &#{1:x});#{0}',
  ],
  [
    "malloc",
    "malloc 分配内存",
    "包含 stdlib.h，检查指针并在用完后 free。",
    "malloc(#{1:n} * sizeof(#{2:int}))#{0}",
  ],
  [
    "free",
    "free 释放内存",
    "归还申请的空间，之后不要再解引用。",
    "free(#{1:p});#{0}",
  ],
  [
    "return",
    "return 返回",
    "结束函数并把结果交给调用者。",
    "return #{1:0};#{0}",
  ],
  [
    "#include",
    "#include 头文件",
    "引入库函数的声明。",
    "#include <#{1:stdio.h}>#{0}",
  ],
];
const extra = [
  [
    "vector",
    "vector 动态数组",
    "用 <vector> 保存长度可变的序列。",
    "std::vector<#{1:int}> #{2:v};#{0}",
  ],
  [
    "string",
    "string 字符串",
    "用 <string> 保存一段文字。",
    "std::string #{1:s};#{0}",
  ],
  [
    "stack",
    "stack 栈",
    "用 <stack> 实现后进先出。",
    "std::stack<#{1:int}> #{2:s};#{0}",
  ],
  [
    "queue",
    "queue 队列",
    "用 <queue> 实现先进先出。",
    "std::queue<#{1:int}> #{2:q};#{0}",
  ],
  [
    "priority_queue",
    "priority_queue 优先队列",
    "用 <queue> 默认先取最大元素。",
    "std::priority_queue<#{1:int}> #{2:pq};#{0}",
  ],
  [
    "cin",
    "cin 输入",
    "用 <iostream> 从输入中读取一个值。",
    "std::cin >> #{1:x};#{0}",
  ],
  [
    "cout",
    "cout 输出",
    "用 <iostream> 输出结果并换行。",
    "std::cout << #{1:x} << '\\n';#{0}",
  ],
  [
    "sort",
    "sort 排序",
    "用 <algorithm> 将区间按升序排列。",
    "std::sort(#{1:v}.begin(), #{1:v}.end());#{0}",
  ],
];
export function teaching(enabled: boolean, isCpp: boolean) {
  const choices = isCpp ? [...common, ...extra] : common;
  function source(ctx: CompletionContext) {
    const token = ctx.matchBefore(/#?[a-zA-Z_]\w*/);
    if (!token) return null;
    const node = syntaxTree(ctx.state).resolveInner(ctx.pos, -1);
    if (/Comment|String|CharLiteral/.test(node.name)) return null;
    const qualified =
      ctx.state.sliceDoc(Math.max(0, token.from - 5), token.from) === "std::";
    const options = choices
      .filter(([word]) => word.startsWith(token.text))
      .map(([, label, detail, body], i) =>
        snippetCompletion(qualified ? body.replace(/^std::/, "") : body, {
          label,
          detail,
          type: "snippet",
          boost: 50 - i,
        }),
      );
    return options.length
      ? { from: token.from, options, filter: false as const }
      : null;
  }
  return autocompletion({
    override: enabled ? [source] : [],
    activateOnTypingDelay: 65,
    interactionDelay: 0,
  });
}
