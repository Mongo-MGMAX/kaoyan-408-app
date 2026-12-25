/**
 * C / C++ 代码逐行中文注释生成器（覆盖代码练习 520 题）
 * 根据每行语法与数据结构语义自动补全清晰易懂的中文行尾注释。
 */
export interface AnnotatedCodeLine {
  no: number;
  code: string;
  comment: string;
  highlight?: boolean;
}

function explainLine(trimmed: string): string {
  if (!trimmed || trimmed === '{' || trimmed === '}' || trimmed === '};') return '';
  if (trimmed.startsWith('//')) return '题目标注的关键步骤提示';
  if (/^#include\s*<iostream>/.test(trimmed)) return '引入标准输入输出流（cin / cout）';
  if (/^#include\s*<stack>/.test(trimmed)) return '引入栈容器 stack（后进先出 LIFO）';
  if (/^#include\s*<queue>/.test(trimmed)) return '引入队列/优先队列容器（先进先出 FIFO / 堆）';
  if (/^#include\s*<vector>/.test(trimmed)) return '引入动态数组容器 vector';
  if (/^#include\s*<algorithm>/.test(trimmed)) return '引入常用算法库（sort / reverse / max / min 等）';
  if (/^#include\s*<string>/.test(trimmed)) return '引入字符串类 string';
  if (/^#include\s*<map>|^#include\s*<unordered_map>/.test(trimmed)) return '引入键值映射/哈希表容器';
  if (/^#include\s*<set>|^#include\s*<unordered_set>/.test(trimmed)) return '引入集合/哈希集合容器';
  if (/^#include\s*<stdio\.h>|^#include\s*<cstdio>/.test(trimmed)) return '引入 C 语言标准输入输出（scanf / printf）';
  if (/^#include\s*<stdlib\.h>|^#include\s*<cstdlib>/.test(trimmed)) return '引入动态内存分配与通用工具库';
  if (/^#include\s*<string\.h>|^#include\s*<cstring>/.test(trimmed)) return '引入 C 风格字符串与内存操作函数';
  if (/^#include/.test(trimmed)) return '引入标准库头文件';
  if (/^using\s+namespace\s+std/.test(trimmed)) return '使用标准命名空间 std，省去 std:: 前缀';
  if (/^int\s+main\s*\(/.test(trimmed)) return '程序主入口函数 main()';
  if (/^struct\s+\w+/.test(trimmed)) return '定义自定义结构体类型（如结点/边）';
  if (/^return\s+0\s*;/.test(trimmed)) return '程序正常结束，返回状态码 0';
  if (/^return\s+1\s*;/.test(trimmed)) return '输入超出合法范围，提前异常退出';
  if (/^return\b/.test(trimmed)) return '返回当前函数的计算结果';
  if (/\.push\s*\(/.test(trimmed)) return '将元素压入栈顶或队尾';
  if (/\.pop\s*\(/.test(trimmed)) return '弹出栈顶或队头元素（不返回值）';
  if (/\.push_back\s*\(/.test(trimmed)) return '在动态数组末尾追加新元素';
  if (/\.pop_back\s*\(/.test(trimmed)) return '移除动态数组末尾元素';
  if (/\.top\s*\(/.test(trimmed) && /cout|printf/.test(trimmed)) return '读取并输出当前栈顶元素';
  if (/\.top\s*\(/.test(trimmed)) return '获取当前栈顶/堆顶元素';
  if (/\.front\s*\(/.test(trimmed)) return '获取当前队头元素';
  if (/\.empty\s*\(/.test(trimmed)) return '判断容器是否为空';
  if (/\.size\s*\(/.test(trimmed)) return '获取容器当前元素个数';
  if (/sort\s*\(/.test(trimmed)) return '对序列区间执行排序（默认升序）';
  if (/reverse\s*\(/.test(trimmed)) return '将序列区间原地逆置';
  if (/stack\s*</.test(trimmed)) return '声明一个栈对象（后进先出 LIFO）';
  if (/priority_queue\s*</.test(trimmed)) return '声明优先队列（默认大根堆）';
  if (/queue\s*</.test(trimmed)) return '声明一个队列对象（先进先出 FIFO）';
  if (/vector\s*</.test(trimmed)) return '声明动态数组并分配指定长度';
  if (/if\s*\(\s*!\s*\(\s*cin/.test(trimmed) || /if\s*\(\s*scanf/.test(trimmed)) return '读入数据并校验输入合法性与边界';
  if (/cin\s*>>/.test(trimmed) || /scanf\s*\(/.test(trimmed)) return '从标准输入读取数据';
  if (/cout\s*<</.test(trimmed) || /printf\s*\(/.test(trimmed)) return '向终端输出最终计算结果';
  if (/^for\s*\(/.test(trimmed)) return '循环遍历序列或按计数迭代执行';
  if (/^while\s*\(/.test(trimmed)) return '当条件满足时持续循环推进';
  if (/^if\s*\(/.test(trimmed)) return '条件分支判断，处理边界或核心规则';
  if (/^else/.test(trimmed)) return '条件不满足时进入备选分支';
  if (/^(int|long|double|float|char|bool)\s+/.test(trimmed)) return '定义局部变量并初始化状态';
  if (/->/.test(trimmed)) return '通过指针访问或修改结点成员/链接关系';
  if (/\+\+|--|\+=|-=/.test(trimmed)) return '更新计数器、下标指针或累加结果';
  return '执行该步赋值或逻辑计算';
}

export function annotateCppCode(code: string): AnnotatedCodeLine[] {
  const lines = code.split(/\r?\n/);
  let nextIsKey = false;
  return lines.map((raw, i) => {
    const trimmed = raw.trim();
    const isKeyMarker = /关键一步|关键行|核心/.test(trimmed);
    const highlight = nextIsKey || isKeyMarker;
    nextIsKey = isKeyMarker;
    return {
      no: i + 1,
      code: raw,
      comment: explainLine(trimmed),
      highlight,
    };
  });
}
