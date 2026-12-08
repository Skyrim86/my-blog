---
title: "离散概率"
weight: 10
description: "样本空间、条件概率、独立性、随机变量、期望与方差；用指示变量做短证明。"
math: true
layout: "reader-chapter"
date: 2026-12-08
draft: false
summary: "样本空间、条件概率、独立性、随机变量、期望与方差；用指示变量做短证明。"
---

> 本章暂为中文导读，尚未按 MCS 原文逐段翻译；后续会替换为全章译文。

## 这一讲要解决什么

概率不是“感觉有多可能”，而是在样本空间上数事件。这一讲把概率论压缩成四件事：**公理、条件概率、独立性、期望**；最后用指示变量与 Markov 不等式做几个漂亮证明。

## 样本空间与概率

**样本空间** $\Omega$ 是所有可能结果的集合；**事件**是 $\Omega$ 的子集。概率函数 $\Pr$ 满足：

1. 非负：$\Pr(A)\ge0$；
2. 归一：$\Pr(\Omega)=1$；
3. 可加：若 $A,B$ 不交，$\Pr(A\cup B)=\Pr(A)+\Pr(B)$。

等可能模型：$|\Omega|=n$ 且每个结果等可能，则 $\Pr(A)=|A|/n$。

**例**：掷两枚公平硬币，$\Omega=\{HH,HT,TH,TT\}$，$\Pr(\text{至少一个正面})=3/4$。

## 条件概率与 Bayes

$$
\Pr(A\mid B)=\frac{\Pr(A\cap B)}{\Pr(B)},\qquad \Pr(B)>0.
$$

**全概率公式**：若 $B_1,\dots,B_n$ 是 $\Omega$ 的划分，

$$
\Pr(A)=\sum_{i=1}^n\Pr(A\mid B_i)\Pr(B_i).
$$

**Bayes 公式**：

$$
\Pr(B_i\mid A)=\frac{\Pr(A\mid B_i)\Pr(B_i)}{\Pr(A)}.
$$

**例**：某种病患病率 $0.1\%$，检测灵敏度 $99\%$，假阳性 $1\%$。阳性后真患病：

$$
\Pr(D\mid +)=\frac{0.99\cdot0.001}{0.99\cdot0.001+0.01\cdot0.999}\approx9.0\%.
$$

即使检测很准，低 base rate 也会让阳性后验很低；这就是 base-rate fallacy。

## 独立性

$A,B$ 独立，若

$$
\Pr(A\cap B)=\Pr(A)\Pr(B).
$$

等价地，$\Pr(A\mid B)=\Pr(A)$（当 $\Pr(B)>0$）。注意“互斥”与“独立”不是一回事：互斥事件（非空）通常不独立。

## 随机变量与期望

随机变量 $X:\Omega\to\mathbb{R}$。期望

$$
\mathbb{E}[X]=\sum_x x\Pr(X=x).
$$

**期望线性**：对任意随机变量 $X,Y$，

$$
\mathbb{E}[X+Y]=\mathbb{E}[X]+\mathbb{E}[Y],
$$

**不需要独立**。这是概率里最常用的“短证明”工具。

**例**：随机排列的固定点期望。令 $X_i=1$ 表示第 $i$ 个位置恰好放第 $i$ 个元素，则 $\Pr(X_i=1)=1/n$，所以

$$
\mathbb{E}\left[\sum_{i=1}^nX_i\right]=\sum_{i=1}^n\frac1n=1.
$$

无论 $n$ 多大，随机排列平均有 1 个固定点。

## 方差与不等式

$$
\operatorname{Var}(X)=\mathbb{E}[(X-\mathbb{E}X)^2]=\mathbb{E}[X^2]-(\mathbb{E}X)^2.
$$

**Markov 不等式**（$X\ge0$）：$\Pr(X\ge a)\le\mathbb{E}[X]/a$。

**Chebyshev 不等式**：$\Pr(|X-\mathbb{E}X|\ge a)\le\operatorname{Var}(X)/a^2$。

**例**：若 $X$ 是 $n$ 次独立伯努利试验的成功次数，$p$ 为成功概率，则 $\mathbb{E}X=np$，$\operatorname{Var}X=np(1-p)$；Chebyshev 给出成功率偏离均值的上界。

## 常见错误

1. **把条件概率倒过来**：$\Pr(A\mid B)\ne\Pr(B\mid A)$。
2. **独立与互斥混淆**：互斥事件不能同时发生，独立事件可以。
3. **期望线性要求独立**：不要求；方差相加才要求独立（或至少不相关）。
4. **忽略 base rate**：罕见病检测的阳性后验通常远低于灵敏度。

## 练习

1. 掷两枚骰子，求点数之和为 7 的概率。
2. 证明 $\mathbb{E}[X+Y]=\mathbb{E}[X]+\mathbb{E}[Y]$（离散情形）。
3. 一个盒子里有 3 红 2 蓝，不放回抽 2 个，求第二次抽到红的概率（用全概率）。
4. 用 Markov 不等式估计：若 $\mathbb{E}X=10$，则 $\Pr(X\ge50)\le ?$。

{{< details "练习提示" >}}
1. 和为 7 的有 $(1,6),(2,5),(3,4),(4,3),(5,2),(6,1)$，共 6/36。
2. 按定义展开 $\sum_x\sum_y (x+y)\Pr(X=x,Y=y)$。
3. 第一次红/蓝分情况：$\frac35\cdot\frac24+\frac25\cdot\frac34=\frac35$。
4. $\Pr(X\ge50)\le10/50=1/5$。
{{< /details >}}

---

**对应教材**：*Mathematics for Computer Science* 概率相关章节（Discrete Probability）。官方教材与视频见 [MIT 6.042J](https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-spring-2015/)；本读本为原创中文整理。
