---
title: "逻辑公式"
weight: 3
description: "真值表、逻辑等价、量词否定与 SAT；把自然语言论证写成可检查的公式。"
math: true
layout: "reader-chapter"
date: 2026-12-08
draft: false
summary: "真值表、逻辑等价、量词否定与 SAT；把自然语言论证写成可检查的公式。"
---

> 本章暂为中文导读，尚未按 MCS 原文逐段翻译；后续会替换为全章译文。

## 这一讲要解决什么

很多证明错误不是算错，而是**逻辑形式**错了：把“或”当成“且”，把“存在”当成“任意”，或者否定错了量词。这一讲把自然语言论证翻译成公式，再用真值表和等价变形检查它。

## 命题联结词

设 $P,Q$ 是命题：

| 联结词 | 记号 | 读法 | 为真的条件 |
| --- | --- | --- | --- |
| 否定 | $\neg P$ | 非 $P$ | $P$ 假 |
| 合取 | $P\land Q$ | $P$ 且 $Q$ | 两者都真 |
| 析取 | $P\lor Q$ | $P$ 或 $Q$ | 至少一个真 |
| 蕴含 | $P\Rightarrow Q$ | 若 $P$ 则 $Q$ | 仅 $P$ 真、$Q$ 假时为假 |
| 等价 | $P\Leftrightarrow Q$ | $P$ 当且仅当 $Q$ | 两者真值相同 |

**真值表**是穷举所有取值。例如 $P\Rightarrow Q$：

| $P$ | $Q$ | $P\Rightarrow Q$ |
| --- | --- | --- |
| T | T | T |
| T | F | F |
| F | T | T |
| F | F | T |

## 常用等价

$$
\begin{aligned}
\neg(P\land Q)&\equiv\neg P\lor\neg Q,\\
\neg(P\lor Q)&\equiv\neg P\land\neg Q,\\
P\Rightarrow Q&\equiv\neg P\lor Q,\\
P\Rightarrow Q&\equiv\neg Q\Rightarrow\neg P,\\
\neg(P\Rightarrow Q)&\equiv P\land\neg Q,\\
P\Leftrightarrow Q&\equiv(P\Rightarrow Q)\land(Q\Rightarrow P).
\end{aligned}
$$

这些都可以用真值表验证；做题时优先用等价变形，比列大表快。

## 量词

- $\forall x\in D,\ P(x)$：定义域 $D$ 中每个 $x$ 都满足 $P$；
- $\exists x\in D,\ P(x)$：$D$ 中至少有一个 $x$ 满足 $P$。

量词的否定：

$$
\neg(\forall x\,P(x))\equiv\exists x\,\neg P(x),\qquad
\neg(\exists x\,P(x))\equiv\forall x\,\neg P(x).
$$

**例**：写出“每个学生都选了一门数学课”的否定。

设 $S(x)$：$x$ 是学生；$M(y)$：$y$ 是数学课；$T(x,y)$：$x$ 选了 $y$。原句：

$$
\forall x\,(S(x)\Rightarrow\exists y\,(M(y)\land T(x,y))).
$$

否定：

$$
\exists x\,(S(x)\land\forall y\,(M(y)\Rightarrow\neg T(x,y))).
$$

也就是“存在一个学生，他什么数学课都没选”。注意否定后 $\exists y$ 变成 $\forall y$，且 $M(y)\land T$ 的否定是 $M(y)\Rightarrow\neg T$。

## 可满足性与 SAT

一个公式是**可满足的**，如果存在一组真值指派使它为真；是**重言式**，如果所有指派都使它为真。SAT 问题问：给定合取范式（CNF），是否存在可满足指派。它是第一个被证明 NP 完全的问题，也是理解“为什么有些问题看起来只能穷举”的入口。

## 常见错误

1. **“或”的歧义**：数学里的 $\lor$ 是包含或，$P\lor Q$ 允许两者都真。
2. **否定蕴含**：$\neg(P\Rightarrow Q)$ 是 $P\land\neg Q$，不是 $P\Rightarrow\neg Q$。
3. **量词顺序**：$\forall x\exists y$ 与 $\exists y\forall x$ 不同。前者允许 $y$ 依赖 $x$，后者要求一个 $y$ 对所有 $x$ 都行。
4. **否定量词只改谓词**：否定 $\forall$ 时忘了把 $\forall$ 换成 $\exists$。

## 练习

1. 用真值表证明 $P\Rightarrow Q\equiv\neg Q\Rightarrow\neg P$。
2. 化简 $\neg(P\land(Q\lor\neg R))$。
3. 写出“存在一个实数，它比所有整数都大”的公式与否定。
4. 判断 $\forall x\exists y\,(x<y)$ 与 $\exists y\forall x\,(x<y)$ 在 $\mathbb{R}$ 上的真假。

{{< details "练习提示" >}}
1. 两列真值表逐行比较。
2. 先用 De Morgan，再用分配律。
3. 原句 $\exists x\in\mathbb{R}\,\forall n\in\mathbb{Z}\,(x>n)$；否定 $\forall x\in\mathbb{R}\,\exists n\in\mathbb{Z}\,(x\le n)$。
4. 前者真（取 $y=x+1$），后者假（不存在比所有实数都大的实数）。
{{< /details >}}

---

**对应教材**：*Mathematics for Computer Science* 第 3 章“Logical Formulas”。官方教材与视频见 [MIT 6.042J](https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-spring-2015/)；本读本为原创中文整理。
