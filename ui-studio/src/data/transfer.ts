import { type Lab } from "./practical";
type Row = [
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  [string, string][],
];
const rows: Row[] = [
  [
    "x-pop",
    "出栈序列的第一个矛盾",
    "输入顺序 1,2,3，能先出 3，再出 1 吗？",
    "不能",
    "可以",
    "s[top-1]!=want",
    "3 弹出时 2 压住 1。若目标在栈内但不在栈顶，继续压入更大的数也无济于事。",
    "试试 2 3 1，注意它合法。这能帮你分清 312 与 231。",
    "while",
    `int n,s[100],top=0,next=1;
if(scanf("%d",&n)!=1 || n<1 || n>100) return 1;
for(int i=0;i<n;i++){
    int want;
    if(scanf("%d",&want)!=1 || want<1 || want>n) return 1;
    while(next<=want) s[top++]=next++;
    if(!top || s[top-1]!=want){ puts("NO"); return 0; }
    top--;
}
puts("YES");`,
    [
      ["3\n3 1 2", "NO"],
      ["3\n2 3 1", "YES"],
      ["4\n2 4 1 3", "NO"],
    ],
  ],
  [
    "x-count",
    "按首项枚举合法出栈序列",
    "4 个数依次入栈，以 2 开头的合法序列有几个？",
    "5",
    "4",
    "dp[in][out+1]",
    "先压入两个再弹出第二个。状态 (in,out) 表示已压入、已弹出个数。已有栈元素才能弹，每条合法操作路径对应一个输出序列。",
    "输入 n 和首项，固定 n=4，试遍首项 1 至 4，求和应为 14。",
    "for",
    `int n,k;
if(scanf("%d%d",&n,&k)!=2 || n<1 || n>20 || k<1 || k>n) return 1;
long long dp[21][21]={0};
dp[k][1]=1;
for(int in=k;in<=n;in++){
    for(int out=1;out<=in;out++){
        if(in<n) dp[in+1][out]+=dp[in][out];
        if(out<in) dp[in][out+1]+=dp[in][out];
    }
}
printf("%lld",dp[n][n]);`,
    [
      ["4 2", "5"],
      ["4 1", "5"],
      ["4 4", "1"],
      ["4 3", "3"],
    ],
  ],
  [
    "x-isa",
    "把 8 位立即数还原成负数",
    "16 位指令 42FBH 中，低字节当补码时是多少？",
    "−5",
    "251",
    "raw-256",
    "先用掩码切出低 8 位。符号位为 1 时，用无符号值减 256。寄存器号在第 11 至 8 位。",
    "输入十六进制指令，输出寄存器号和有符号立即数。试试 4F80 与 4F7F。",
    "if",
    `unsigned ir;
if(scanf("%x",&ir)!=1 || ir>65535) return 1;
int raw=ir & 255;
int imm=raw>=128 ? raw-256 : raw;
printf("%u %d",(ir>>8)&15,imm);`,
    [
      ["42FB", "2 -5"],
      ["4F80", "15 -128"],
      ["4F7F", "15 127"],
    ],
  ],
  [
    "x-tlb",
    "TLB 组号和标记",
    "页大小 256 B、4 组，虚页 22 映射到第几组（从 0 起）？",
    "2",
    "1",
    "vpn >> 2",
    "先去掉 8 位页内偏移。虚页号最低 2 位选组，余下高位为标记。有效位为 0 时标记不能证明命中。",
    "输入十六进制虚拟地址，输出十进制虚页号、组号与标记。只改变最低两位十六进制数字再运行。",
    "int",
    `unsigned va;
if(scanf("%x",&va)!=1 || va>65535) return 1;
unsigned vpn=va>>8;
printf("%u %u %u",vpn,vpn&3,vpn >> 2);`,
    [
      ["16A0", "22 2 5"],
      ["16FF", "22 2 5"],
      ["1A00", "26 2 6"],
    ],
  ],
  [
    "x-clock",
    "时钟中断与抢占边界",
    "时钟在 10、20、30 ms 触发。高优先级任务在 14 ms 到达，何时能抢占？",
    "20 ms",
    "14 ms",
    "(arrival+tick-1)/tick",
    "时钟从 0 起等间隔触发。若同刻先处理到达，再执行调度，最早抢占时刻就是向上取整到时钟边界。",
    "输入到达时刻与时钟间隔（ms），输出最早可抢占时刻及等待时长。试试恰好踩在边界上。",
    "int",
    `int arrival,tick;
if(scanf("%d%d",&arrival,&tick)!=2 || arrival<0 || arrival>100000 || tick<1 || tick>1000) return 1;
int start=(arrival+tick-1)/tick*tick;
printf("%d %d",start,start-arrival);`,
    [
      ["14 10", "20 6"],
      ["20 10", "20 0"],
      ["14 1", "14 0"],
    ],
  ],
  [
    "x-inode",
    "从字节偏移定位索引块",
    "块长 4096 B，有 5 项直接地址。偏移 20480 还在直接区吗？",
    "不在",
    "在",
    "block < 5",
    "逻辑块从 0 起，前 5 块是 0 至 4。inode 已缓存时，进入一次间接区还要读一次索引块。",
    "输入偏移量，输出逻辑块号、块内偏移、冷缓存读块数。块号占 4 B，限直接与一次间接范围。",
    "printf",
    `int off;
if(scanf("%d",&off)!=1 || off<0 || off>=1029*4096) return 1;
int block=off/4096;
printf("%d %d %d",block,off%4096,block < 5 ? 1 : 2);`,
    [
      ["21460", "5 980 2"],
      ["20479", "4 4095 1"],
      ["20480", "5 0 2"],
    ],
  ],
  [
    "x-tcp",
    "TCP 按 ACK 推进窗口",
    "接收窗口为 2 段，拥塞窗口增至 4 段，一轮最多发几段？",
    "2",
    "4",
    "cw<rw",
    "按轮模型中，发送量同时受两窗口和剩余数据限制。慢开始阶段每确认一段增加一个 MSS。握手计一轮，第三次握手可携带数据。",
    "输入总段数、接收窗口（段）、RTT（ms）。初始 cwnd=1，始终慢开始，忽略发送时间，输出从 SYN 到最后数据确认的毫秒数。",
    "while",
    `int left,rw,rtt;
if(scanf("%d%d%d",&left,&rw,&rtt)!=3 || left<1 || left>10000 || rw<1 || rtt<1 || rtt>1000) return 1;
int cw=1,rounds=1;
while(left>0){
    int send=cw<rw?cw:rw;
    if(send>left) send=left;
    left-=send;
    cw+=send;
    ++rounds;
}
printf("%d",rounds*rtt);`,
    [
      ["4 2 5", "20"],
      ["7 4 10", "40"],
      ["7 1 10", "80"],
    ],
  ],
];
export const transfers: Lab[] = rows.map(
  ([
    id,
    title,
    question,
    right,
    wrong,
    anchor,
    why,
    task,
    word,
    body,
    cases,
  ]) => ({
    id,
    title,
    question,
    right,
    wrong,
    anchor,
    why,
    task,
    word,
    cases,
    prompt: task,
    cost: "先手算边界，再对照输出。",
    pre: "#include <stdio.h>\n",
    stub: "int main(void)",
    driver: "",
    solution:
      "int main(void) {\n    " +
      body.replaceAll("\n", "\n    ") +
      "\n    return 0;\n}",
  }),
);
