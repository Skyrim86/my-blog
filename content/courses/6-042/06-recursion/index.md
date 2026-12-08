---
title: "递归与结构归纳"
weight: 6
description: "MCS 第 6 章中文翻译：递归定义、字符串、结构归纳、匹配括号、递归函数与算术表达式。"
math: true
layout: "reader-chapter"
date: 2026-12-08
draft: false
summary: "MCS 第 6 章中文翻译：递归定义、字符串、结构归纳、匹配括号、递归函数与算术表达式。"
---

> **译自** *Mathematics for Computer Science*（Lehman、Leighton、Meyer，2015-05-18 修订版）第 6 章“Recursive Data Types”。译文按源教材的 CC BY-NC-SA 3.0 许可发布；删去部分重复的习题编号与版式标记，正文论证保留。原文与课程视频见 [MIT 6.042J](https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-spring-2015/)。

**递归数据类型**在编程中处于核心位置，而归纳本质上就是关于它们的。递归数据类型由**递归定义**规定：说明怎样从已有元素构造新元素。每个递归数据类型还配有性质或函数的递归定义。最重要的是，基于递归定义有**结构归纳**方法，用来证明该类型的所有数据都有某个性质。

本章看几个递归数据类型和递归函数的例子：

- 字符字符串；
- “平衡”的括号串；
- 非负整数；
- 算术表达式。

## 6.1 递归定义与结构归纳

先用字符串说明递归定义和证明。平时我们把字符串当成理所当然；把它看成递归数据类型很有启发。字符串是个好例子，因为你会看到一些容易理解、或你已经知道的东西的递归定义，于是可以专注于定义**怎样工作**，而不必先弄清它们有什么用。

递归数据类型的定义有两部分：

- **基例**：规定某些已知数学元素属于该类型；
- **构造例**：规定怎样从已构造的元素或基元素构造新元素。

给定字符集 $A$ 上的字符串定义遵循这个模式：

**定义 6.1.1**：设 $A$ 是非空集合，叫**字母表**，元素叫**字符**、**字母**或**符号**。$A$ 上的字符串递归数据类型 $A^*$ 定义如下：

- **基例**：空串 $\varepsilon$ 在 $A^*$ 中。
- **构造例**：若 $a\in A$，$s\in A^*$，则有序对 $\langle a,s\rangle\in A^*$。

所以 $\{0,1\}^*$ 是二进制串。通常把二进制串看成 0/1 序列；例如长度 4 的串 1011 看成 4 元组 $(1,0,1,1)$。但按递归定义 6.1.1，这个串表示为嵌套对：

$$
\langle 1,\langle 0,\langle 1,\langle 1,\varepsilon\rangle\rangle\rangle\rangle.
$$

嵌套对很麻烦，看起来也怪，但它们反映 Scheme/Python 这类语言里字符列表的表示方式：$\langle a,s\rangle$ 对应 `cons(a,s)`。注意我们没说空串具体怎样表示；只要能把空串和非空串区分开，怎么表示都行。

继续递归方法，定义字符串长度。

**定义 6.1.2**：字符串 $s$ 的**长度** $|s|$ 按 $s\in A^*$ 的定义递归规定：

- **基例**：$|\varepsilon|:=0$。
- **构造例**：$|\langle a,s\rangle|:=1+|s|$。

长度的定义遵循一个标准模式：递归数据类型上的函数，可以用与数据类型定义相同的分情况来递归定义。具体说，要定义递归数据类型上的函数 $f$，先定义 $f$ 在数据类型基例上的值，再在每个构造例中用 $f$ 在组件数据上的值来定义 $f$ 的值。

再看一个例子：字符串 $s,t$ 的**连接** $s\cdot t$，是先 $s$ 的字母、后 $t$ 的字母组成的串。这是连接的清楚数学定义；用 Scheme/Python 列表说，$s\cdot t$ 就是 `append(s,t)`。下面是连接的递归定义。

**定义 6.1.3**：字符串 $s,t\in A^*$ 的**连接** $s\cdot t$ 按 $s\in A^*$ 的定义递归规定：

- **基例**：$\varepsilon\cdot t:=t$。
- **构造例**：$\langle a,s\rangle\cdot t:=\langle a,s\cdot t\rangle$。

### 6.1.1 结构归纳

**结构归纳**是证明递归定义数据类型的所有元素都有某性质的方法。结构归纳证明有两部分，对应递归定义：

- 证明每个基例元素有该性质；
- 证明每个构造例元素有该性质，前提是构造器作用在已有该性质的元素上。

例如，可以用结构归纳验证熟悉的事实：两个字符串连接的长度等于长度之和。

**定理 6.1.4**：对所有 $s,t\in A^*$，

$$
|s\cdot t|=|s|+|t|.
$$

**证明**：对 $s\in A^*$ 的定义做结构归纳。归纳假设是

$$
P(s)::=\forall t\in A^*:\ |s\cdot t|=|s|+|t|.
$$

**基例**（$s=\varepsilon$）：

$$
|\varepsilon\cdot t|=|t|=0+|t|=|\varepsilon|+|t|.
$$

**构造例**：设 $s=\langle a,r\rangle$，并假设归纳假设 $P(r)$ 成立。要证 $P(s)$：

$$
\begin{aligned}
|\langle a,r\rangle\cdot t|
&=|\langle a,r\cdot t\rangle| &&\text{（连接定义，构造例）}\\
&=1+|r\cdot t| &&\text{（长度定义，构造例）}\\
&=1+(|r|+|t|) &&\text{（由 }P(r)\text{）}\\
&=(1+|r|)+|t|\\
&=|\langle a,r\rangle|+|t| &&\text{（长度定义，构造例）}\\
&=|s|+|t|.
\end{aligned}
$$

这证明了 $P(s)$，完成构造例。由结构归纳，$P(s)$ 对所有 $s\in A^*$ 成立。证毕。

这个证明说明了一般原则：

**结构归纳原理**：设 $P$ 是递归定义数据类型 $R$ 上的谓词。若

- 对每个基例元素 $b\in R$，$P(b)$ 为真；
- 对所有二元构造器 $c$，对任意 $r,s\in R$，$[P(r)\land P(s)]\Rightarrow P(c(r,s))$；对其他元数的构造器类似；

则对所有 $r\in R$，$P(r)$ 为真。

### 6.1.2 再补一点

字符 $c\in A$ 在字符串 $s$ 中出现的次数 $\#_c(s)$，也有基于 $s\in A^*$ 定义的简单递归定义。

**定义 6.1.5**：

- **基例**：$\#_c(\varepsilon):=0$。
- **构造例**：
  $$
  \#_c(\langle a,s\rangle):=
  \begin{cases}
  \#_c(s), & a\ne c,\\
  1+\#_c(s), & a=c.
  \end{cases}
  $$

下一节需要下面的引理：

**引理 6.1.6**：$\#_c(s\cdot t)=\#_c(s)+\#_c(t)$。

证明用结构归纳，留作习题 6.7。

## 6.2 匹配括号串

设 $\{$`[`$,$`]`$\}^*$ 是所有方括号串的集合。例如下面两个串都在这个集合里：

$$
\texttt{[]][[[[[]]} \quad\text{和}\quad \texttt{[[[]][]]}.
\tag{6.1}
$$

若括号按通常方式“配对”，称串 $s$ 是**匹配串**。上例左边的串不匹配，因为第二个右括号没有对应左括号；右边的串匹配。

下面用几种递归定义和函数来研究匹配串。这些性质很直接，你可能问它们在计算机科学里有什么用。诚实地说：“**不再**有多大用处。”原因是计算机科学的一大成功，见下框说明。

> **表达式解析**：20 世纪 50、60 年代计算机科学早期，编写有效的编程语言编译器是核心问题。编译程序的关键之一就是表达式解析。一个显著问题是：给定 `y + 7 * x + y * z^2` 这样的表达式，怎样加括号决定求值顺序？是 `(y+7)*(x+y)*z^2`，还是 `x+(y*z^2)`……？Turing 奖最终授予 Robert W. Floyd，部分原因是他发现了简单插入括号的方法。70、80 年代，解析技术被封装进编译器-编译器，从表达式文法自动生成解析器。解析自动化太有效，以至于 90 年代它已从计算机课程中基本消失。

匹配串可以很好地刻画为递归数据类型：

**定义 6.2.1**：递归定义字符串集合 $\mathit{RecMatch}$：

- **基例**：$\varepsilon\in\mathit{RecMatch}$。
- **构造例**：若 $s,t\in\mathit{RecMatch}$，则 $[s]t\in\mathit{RecMatch}$。

这里 $[s]t$ 指字符串连接，完整写法是 $[\,\cdot s\cdot ]\cdot t$；以后省略连接点。

由基例 $\varepsilon\in\mathit{RecMatch}$，在构造例中取 $s=t=\varepsilon$，得 $[]=[]\in\mathit{RecMatch}$。再反复应用构造例：

$$
\texttt{[][]}=\texttt{[]}\texttt{[]}\in\mathit{RecMatch},
\quad
\texttt{[[]]}=\texttt{[[]]}\in\mathit{RecMatch},
\quad
\texttt{[[]][]}\in\mathit{RecMatch}.
$$

显然，括号要匹配，左右括号数必须相等。下面从递归定义仔细证明。

**引理**：$\mathit{RecMatch}$ 中每个串的左右括号数相等。

**证明**：对定义做结构归纳。归纳假设

$$
P(s)::=\#_{[}(s)=\#_{]}(s).
$$

**基例**：$P(\varepsilon)$ 成立，因为 $\#_{[}(\varepsilon)=0=\#_{]}(\varepsilon)$。

**构造例**：由结构归纳假设，假设 $P(s)$ 和 $P(t)$，要证 $P([s]t)$：

$$
\begin{aligned}
\#_{[}([s]t)
&=\#_{[}([)+\#_{[}(s)+\#_{[}(])+\#_{[}(t) &&\text{（引理 6.1.6）}\\
&=1+\#_{[}(s)+0+\#_{[}(t) &&\text{（}\#_{[}\text{ 的定义）}\\
&=1+\#_{]}(s)+0+\#_{]}(t) &&\text{（由 }P(s),P(t)\text{）}\\
&=0+\#_{]}(s)+1+\#_{]}(t)\\
&=\#_{]}([)+\#_{]}(s)+\#_{]}(])+\#_{]}(t) &&\text{（}\#_{]}\text{ 的定义）}\\
&=\#_{]}([s]t) &&\text{（引理 6.1.6）}
\end{aligned}
$$

这完成构造例。由结构归纳，$P(s)$ 对所有 $s\in\mathit{RecMatch}$ 成立。证毕。

> **警告**：递归数据类型的定义允许同一个元素用多种方式构造时，称定义是**歧义**的。我们特意选择 $\mathit{RecMatch}$ 的无歧义定义，以保证递归定义的函数总是良定义。在歧义定义上递归定义函数通常不行。

为说明问题，看匹配串的另一种定义。

**定义 6.2.2**：递归定义集合 $\mathit{AmbRecMatch}\subseteq\{[,]\}^*$：

- **基例**：$\varepsilon\in\mathit{AmbRecMatch}$；
- **构造例**：若 $s,t\in\mathit{AmbRecMatch}$，则 $[s]$ 和 $st$ 也在 $\mathit{AmbRecMatch}$。

很容易看出，$\mathit{AmbRecMatch}$ 只是 $\mathit{RecMatch}$ 的另一种定义，即两者相等（见习题 6.15）。$\mathit{AmbRecMatch}$ 的定义可以说更容易理解，但我们不用它，因为它有歧义，而更绕的 $\mathit{RecMatch}$ 无歧义。为什么这重要？定义构造匹配串所需操作次数 $f(s)$，按 $s\in\mathit{AmbRecMatch}$ 递归：

$$
f(\varepsilon):=0,\qquad
f([s]):=1+f(s),\qquad
f(st):=1+f(s)+f(t).
$$

这定义看起来可以，其实不行：$f(\varepsilon)$ 会得到两个值，于是

$$
0=f(\varepsilon)=f(\varepsilon\varepsilon)=1+f(\varepsilon)+f(\varepsilon)=1+0+0=1,
$$

这绝不是我们想要的情况！

## 6.3 非负整数上的递归函数

非负整数可以看成递归数据类型。

**定义 6.3.1**：集合 $\mathbb{N}$ 递归定义为：

- $0\in\mathbb{N}$；
- 若 $n\in\mathbb{N}$，则 $n$ 的**后继** $n+1\in\mathbb{N}$。

要点是：普通归纳不过是这个递归定义上的结构归纳的特例。这也解释了非负整数上熟悉的递归函数定义。

### 6.3.1 一些标准的 $\mathbb{N}$ 上递归函数

**例 6.3.2（阶乘）**：这个函数常写作 $n!$，后面章节会经常见到。这里用记号 $\operatorname{fac}(n)$：

- $\operatorname{fac}(0):=1$；
- $\operatorname{fac}(n+1):=(n+1)\operatorname{fac}(n)$，$n\ge0$。

**例 6.3.3（斐波那契数）**：800 年前为建模人口增长而出现。第 $n$ 个斐波那契数 $F(n)$ 递归定义：

$$
F(0):=0,\quad F(1):=1,\quad F(n):=F(n-1)+F(n-2)\ \text{for }n\ge2.
$$

递归从 $n=2$ 开始，基例是 0 和 1；因为递归依赖前两个值。$F(4)$ 是多少？$F(2)=1$，$F(3)=2$，所以 $F(4)=3$。序列开头是 $0,1,1,2,3,5,8,13,21,\ldots$。

**例 6.3.4（求和记号）**：令 $S(n)$ 表示 $\sum_{i=1}^n f(i)$。递归定义：

- $S(0):=0$；
- $S(n+1):=f(n+1)+S(n)$，$n\ge0$。

### 6.3.2 不良函数定义

递归定义函数时还有些坑。主要问题是递归定义没有遵循底层数据类型的递归定义。下面是一些看起来像非负整数函数定义、其实不是的例子。

$$
f_1(n):=2+f_1(n-1).
\tag{6.2}
$$

这个“定义”没有基例。若某个 $f_1$ 满足 (6.2)，那么给 $f_1$ 的值加一个常数得到的函数也满足；所以 (6.2) 不唯一确定 $f_1$。

$$
f_2(n):=
\begin{cases}
0, & n=0,\\
f_2(n+1), & \text{otherwise}.
\end{cases}
\tag{6.3}
$$

这个“定义”有基例，但仍不唯一确定 $f_2$：任何在 0 处为 0、别处为常数的函数都满足。按典型编程语言，计算 $f_2(1)$ 会递归调用 $f_2(2)$、$f_2(3)$……永不停止。这种“操作式”解释把 (6.3) 看成部分函数：除 0 外处处无定义。

$$
f_3(n):=
\begin{cases}
0, & 2\mid n,\\
1, & 3\mid n,\\
2, & \text{otherwise}.
\end{cases}
\tag{6.4}
$$

这个“定义”不一致：它要求 $f_3(6)=0$ 又要求 $f_3(6)=1$，所以什么也没定义。

数学家一直在研究下面这个函数规格，称为 **Collatz 猜想**：

$$
f_4(n):=
\begin{cases}
1, & n\le1,\\
f_4(n/2), & n>1\text{ 且 }n\text{ 为偶数},\\
f_4(3n+1), & n>1\text{ 且 }n\text{ 为奇数}.
\end{cases}
\tag{6.5}
$$

例如 $f_4(3)=1$，因为

$$
3\mapsto10\mapsto5\mapsto16\mapsto8\mapsto4\mapsto2\mapsto1.
$$

常函数 $1$ 满足 (6.5)，但不知道还有没有别的函数满足。问题在于第三种情况用比 $n$ 更大的参数定义 $f_4(n)$，所以不能用 $\mathbb{N}$ 上的归纳证明。已知任何满足 (6.5) 的 $f_4$ 对所有到 $10^{18}$ 以上的 $n$ 都等于 1。

最后一个例子是 **Ackermann 函数**，它对两个非负参数增长极快。其反函数增长极慢——比 $\log n,\log\log n,\log\log\log n,\ldots$ 都慢，但无界增长。这个反函数出现在分析 Union-Find 算法时。

Ackermann 函数 $A$ 递归定义：

$$
A(m,n)=2n,\quad \text{若 }m=0\text{ 或 }n\le1;
\tag{6.6}
$$

$$
A(m,n)=A(m-1,A(m,n-1)),\quad \text{否则}.
\tag{6.7}
$$

这些规则不寻常，因为 $A(m,n)$ 的定义涉及可能比 $m,n$ 大很多的参数。上面的 $f_2$ 说明：用小参数定义大参数很容易导致不终止。Ackermann 函数的定义其实没问题，但证明这一点需要一些巧思（见习题 6.17）。

## 6.4 算术表达式

表达式求值是编程语言的关键功能；把表达式看成递归数据类型，是理解其处理方式的关键。用一个玩具例子：只含一个变量 $x$ 的算术表达式，如 $3x^2+2x+1$。这类表达式的数据类型叫 $\mathit{Aexp}$。

**定义 6.4.1**：

- **基例**：
  - 变量 $x\in\mathit{Aexp}$；
  - 任意非负整数 $k$ 的阿拉伯数字 $k\in\mathit{Aexp}$。
- **构造例**：若 $e,f\in\mathit{Aexp}$，则
  - $[e+f]\in\mathit{Aexp}$，叫**和**，$e,f$ 叫**加数**；
  - $[e*f]\in\mathit{Aexp}$，叫**积**，$e,f$ 叫**乘数**与被乘数；
  - $-[e]\in\mathit{Aexp}$，叫**负**。

注意 $\mathit{Aexp}$ 完全加括号，不允许指数。所以多项式 $3x^2+2x+1$ 的 $\mathit{Aexp}$ 版本正式写法是

$$
[[3*[x*x]]+[[2*x]+1]].
\tag{6.8}
$$

这些括号和 `*` 会让例子很乱，所以常用 $3x^2+2x+1$ 这种简写；但要记住它不是 $\mathit{Aexp}$，而是 $\mathit{Aexp}$ 的**缩写**。

### 6.4.1 用 $\mathit{Aexp}$ 求值与替换

因为 $\mathit{Aexp}$ 中唯一变量是 $x$，表达式的值由 $x$ 的值决定。例如 $x=3$ 时，$3x^2+2x+1$ 的值为 34。一般地，给定表达式 $e$ 和 $x$ 的整数值 $n$，可以求值 $\operatorname{eval}(e,n)$。用递归定义规定求值过程很方便。

**定义 6.4.2**：**求值函数** $\operatorname{eval}:\mathit{Aexp}\times\mathbb{Z}\to\mathbb{Z}$ 按 $e\in\mathit{Aexp}$ 递归定义。设 $n$ 是任意整数。

- **基例**：
  $$
  \operatorname{eval}(x,n):=n,
  \tag{6.9}
  $$
  $$
  \operatorname{eval}(k,n):=k.
  \tag{6.10}
  $$
- **构造例**：
  $$
  \operatorname{eval}([e_1+e_2],n):=\operatorname{eval}(e_1,n)+\operatorname{eval}(e_2,n),
  \tag{6.11}
  $$
  $$
  \operatorname{eval}([e_1*e_2],n):=\operatorname{eval}(e_1,n)\cdot\operatorname{eval}(e_2,n),
  \tag{6.12}
  $$
  $$
  \operatorname{eval}(-[e_1],n):=-\operatorname{eval}(e_1,n).
  \tag{6.13}
  $$

例如 $x=2$ 时，递归定义这样算出 $3+x^2$：

$$
\begin{aligned}
\operatorname{eval}([3+[x*x]],2)
&=\operatorname{eval}(3,2)+\operatorname{eval}([x*x],2)\\
&=3+(\operatorname{eval}(x,2)\cdot\operatorname{eval}(x,2))\\
&=3+(2\cdot2)\\
&=7.
\end{aligned}
$$

**替换**：把表达式代入变量，是编译器和代数系统的标准操作。例如把 $3x$ 代入 $x(x-1)$ 中的 $x$，得到 $3x(3x-1)$。用 $\operatorname{subst}(f,e)$ 表示把 $\mathit{Aexp}$ $f$ 代入 $e$ 中每个 $x$ 的结果。于是

$$
\operatorname{subst}(3x,x(x-1))=3x(3x-1).
$$

替换函数有简单递归定义。

**定义 6.4.3**：从 $\mathit{Aexp}\times\mathit{Aexp}$ 到 $\mathit{Aexp}$ 的**替换函数**按 $e\in\mathit{Aexp}$ 递归定义。设 $f$ 是任意 $\mathit{Aexp}$。

- **基例**：
  $$
  \operatorname{subst}(f,x):=f,
  \tag{6.14}
  $$
  $$
  \operatorname{subst}(f,k):=k.
  \tag{6.15}
  $$
- **构造例**：
  $$
  \operatorname{subst}(f,[e_1+e_2]):=[\operatorname{subst}(f,e_1)+\operatorname{subst}(f,e_2)],
  \tag{6.16}
  $$
  $$
  \operatorname{subst}(f,[e_1*e_2]):=[\operatorname{subst}(f,e_1)*\operatorname{subst}(f,e_2)],
  \tag{6.17}
  $$
  $$
  \operatorname{subst}(f,-[e_1]):=-[\operatorname{subst}(f,e_1)].
  \tag{6.18}
  $$

例如把 $3x$ 代入 $x(x-1)$，递归定义得到

$$
\operatorname{subst}(3x,x(x-1))=[[3*x]*[[3*x]+-[1]]]=3x(3x-1).
$$

现在要求在 $x=2$ 时求 $\operatorname{subst}(3x,x(x-1))$ 的值。有两种方法。

第一种：先做替换得到 $3x(3x-1)$，再在 $x=2$ 时求值，即递归计算 $\operatorname{eval}(3x(3x-1),2)$，得到 30。这叫**替换模型**（Substitution Model）。替换后 $3x$ 出现两次，所以计算其值的乘法 $3\cdot2$ 也要做两次。

第二种：**环境模型**（Environment Model）。在 $x=2$ 时先算 $3x$，只做一次乘法得 6；再在 $x=6$ 时算 $x(x-1)$，得 $6\cdot5=30$。这对应表达式

$$
\operatorname{eval}(x(x-1),\operatorname{eval}(3x,2)).
\tag{6.20}
$$

环境模型只算一次 $3x$，比替换模型少一次乘法。

但怎么知道两种方法最终得到的整数相同？可以用结构归纳证明：

**定理 6.4.4**：对所有 $e,f\in\mathit{Aexp}$ 和 $n\in\mathbb{Z}$，

$$
\operatorname{eval}(\operatorname{subst}(f,e),n)=\operatorname{eval}(e,\operatorname{eval}(f,n)).
\tag{6.21}
$$

**证明**：对 $e$ 做结构归纳。

**基例**：

- 情况 $x$：左边由替换定义得 $\operatorname{eval}(f,n)$，右边由求值定义也得 $\operatorname{eval}(f,n)$。
- 情况 $k$：左边由替换和求值定义得 $k$，右边两次应用求值定义也得 $k$。

**构造例**：

- 情况 $[e_1+e_2]$：由结构归纳假设，对所有 $f,n$，
  $$
  \operatorname{eval}(\operatorname{subst}(f,e_i),n)=\operatorname{eval}(e_i,\operatorname{eval}(f,n))
  \tag{6.22}
  $$
  对 $i=1,2$ 成立。要证
  $$
  \operatorname{eval}(\operatorname{subst}(f,[e_1+e_2]),n)=\operatorname{eval}([e_1+e_2],\operatorname{eval}(f,n)).
  \tag{6.23}
  $$
  左边由替换定义等于
  $$
  \operatorname{eval}([\operatorname{subst}(f,e_1)+\operatorname{subst}(f,e_2)],n),
  $$
  由求值定义等于
  $$
  \operatorname{eval}(\operatorname{subst}(f,e_1),n)+\operatorname{eval}(\operatorname{subst}(f,e_2),n),
  $$
  由归纳假设 (6.22) 等于
  $$
  \operatorname{eval}(e_1,\operatorname{eval}(f,n))+\operatorname{eval}(e_2,\operatorname{eval}(f,n)),
  $$
  最后由求值定义等于 (6.23) 的右边。
- 情况 $[e_1*e_2]$：类似。
- 情况 $-[e_1]$：更容易。

这覆盖所有构造例，完成结构归纳。证毕。

## 6.5 计算机科学中的归纳

归纳是强大而广泛的证明技术，所以我们用了整整两章。强归纳及其特例普通归纳适用于任何有非负整数“大小”的对象——包括所有逐步计算过程。结构归纳则超越数数，为递归数据类型和递归计算提供简单自然的证明方法。

很多递归定义的数据都有非负整数大小，例如字符串长度、$\mathit{Aexp}$ 的操作数；于是可以用关于大小的普通归纳证明性质。但这种做法往往比结构归纳更繁琐。事实上，结构归纳在理论上比普通归纳更强；不过它更强只体现在无限数据类型（如无限树）上，实践中不重要。重要的是：对递归定义的数据类型，结构归纳简单自然，是每个计算机科学家都应该掌握的技术。

{{< note "注释 · 结构归纳到底在归纳什么" >}}
普通归纳对数字 $n$ 归纳；结构归纳对**数据的构造过程**归纳。你不是假设“$n$ 时成立”，而是假设“子结构成立”，再证明“用构造器拼起来也成立”。字符串的 $\langle a,s\rangle$、括号的 $[s]t$、表达式的 $[e+f]$ 都是构造器；证明时按这些构造器分情况即可。
{{< /note >}}

{{< note "本章小结" >}}
- **递归定义**：基例 + 构造例；函数也按同样分情况递归定义。
- **结构归纳**：基例成立；构造器在子结构成立时保持性质。
- **歧义定义**：同一元素能用多种方式构造时，递归函数可能不良定义；$\mathit{AmbRecMatch}$ 是反例。
- **匹配括号**：$\mathit{RecMatch}$ 的无歧义定义；结构归纳证明左右括号数相等。
- **递归函数**：阶乘、斐波那契、求和；没有基例、递归不缩小、或自相矛盾的定义都不合法。
- **算术表达式**：$\mathit{Aexp}$ 的求值与替换；结构归纳证明替换模型与环境模型一致。
{{< /note >}}

## 自学补充 · 练习与自测

1. 用结构归纳证明 $|s\cdot t|=|s|+|t|$。
2. 用结构归纳证明 $\#_c(s\cdot t)=\#_c(s)+\#_c(t)$。
3. 证明 $\mathit{RecMatch}$ 中每个串的左右括号数相等。
4. 说明为什么 $f_2(n)=f_2(n+1)$（$n>0$）不是合法的递归定义。
5. 对 $\mathit{Aexp}$ 证明 $\operatorname{eval}(\operatorname{subst}(f,e),n)=\operatorname{eval}(e,\operatorname{eval}(f,n))$ 的加法情况。

{{< details "参考答案与评分点" >}}
1. 基例 $s=\varepsilon$：左边 $|t|$，右边 $0+|t|$。构造例 $s=\langle a,r\rangle$：用连接和长度定义，再用归纳假设。**评分点**：每一步注明用的定义。
2. 基例 $\#_c(\varepsilon)=0$。构造例分 $a=c$ 与 $a\ne c$，用连接定义和 $\#_c$ 定义，再用归纳假设。**评分点**：两种情况都要写。
3. 基例空串 0=0；构造例 $[s]t$ 用引理 6.1.6 展开，左右各加 1，再用 $P(s),P(t)$。**评分点**：说明 $[s]t$ 的括号计数分解。
4. 它没有基例，且递归调用参数变大；任何在 0 处为 0、别处为常数的函数都满足，所以不唯一确定函数。**评分点**：指出“无基例/不缩小/不唯一”中的至少两点。
5. 左边用替换定义变成 $\operatorname{eval}([\operatorname{subst}(f,e_1)+\operatorname{subst}(f,e_2)],n)$，用求值定义拆成两项，再用归纳假设，最后用求值定义合并。**评分点**：引用归纳假设的适用范围。
{{< /details >}}

---

**译注**：本译文保留原文章节编号、定义、定理与论证顺序；为控制篇幅，删去部分重复的习题编号、页边注和纯排版说明。习题请直接使用 MCS 原书第 6 章（Problems 6.1–6.20）。译文按 CC BY-NC-SA 3.0 发布，与源教材一致。
