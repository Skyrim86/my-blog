---
title: "数论与模运算"
weight: 8
description: "整除、最大公约数、欧几里得算法、同余、欧拉定理与 RSA。"
math: true
layout: "reader-chapter"
date: 2026-12-08
draft: false
summary: "整除、最大公约数、欧几里得算法、同余、欧拉定理与 RSA。"
---

> 本章暂为中文导读，尚未按 MCS 原文逐段翻译；后续会替换为全章译文。

## 这一讲要解决什么

数论是密码学与算法的基础。这一讲从“整除”走到“模逆元”，最后用 RSA 把定理串起来：为什么加密能公开、解密却需要私钥。

## 整除与最大公约数

若存在整数 $k$ 使 $a=bk$，称 $b$ 整除 $a$，记 $b\mid a$。基本性质：

- 若 $a\mid b$ 且 $b\mid c$，则 $a\mid c$；
- 若 $a\mid b$ 且 $a\mid c$，则 $a\mid (bx+cy)$ 对任意整数 $x,y$。

$g=\gcd(a,b)$ 是同时整除 $a,b$ 的最大正整数。**Bezout 定理**：存在整数 $x,y$ 使

$$
ax+by=\gcd(a,b).
$$

特别地，$a,b$ 互素当且仅当存在 $x,y$ 使 $ax+by=1$。

## 欧几里得算法

$$
\gcd(a,b)=\gcd(b,\ a\bmod b),\qquad \gcd(a,0)=a.
$$

**例**：$\gcd(84,36)$：

$$
84=2\cdot36+12,\quad 36=3\cdot12+0,
$$

所以 $\gcd=12$。

算法每步余数严格变小，因此终止；由“整除关系在替换下保持”可证明正确性。

## 同余

若 $m\mid(a-b)$，称 $a\equiv b\pmod m$。同余保持加法、减法、乘法：

$$
a\equiv b,\ c\equiv d\pmod m\ \Rightarrow\ a+c\equiv b+d,\ ac\equiv bd\pmod m.
$$

**模逆元**：若 $\gcd(a,m)=1$，存在 $a^{-1}$ 使 $a a^{-1}\equiv1\pmod m$。用扩展欧几里得算法求。

**例**：求 $17^{-1}\pmod{101}$。解 $17x+101y=1$。用欧几里得回代得 $x=6$，因为 $17\cdot6=102\equiv1\pmod{101}$。

## 欧拉定理与费马小定理

**欧拉函数** $\varphi(n)$：$1\le k\le n$ 中与 $n$ 互素的个数。若 $n=pq$ 且 $p,q$ 为不同素数，则

$$
\varphi(n)=(p-1)(q-1).
$$

**欧拉定理**：若 $\gcd(a,n)=1$，则

$$
a^{\varphi(n)}\equiv1\pmod n.
$$

**费马小定理**：若 $p$ 为素数且 $p\nmid a$，则 $a^{p-1}\equiv1\pmod p$。

**例**：$3^{100}\bmod 7$。由费马小定理 $3^6\equiv1$，而 $100=6\cdot16+4$，所以 $3^{100}\equiv3^4=81\equiv4\pmod7$。

## RSA

1. 选两个大素数 $p,q$，令 $n=pq$，$\varphi(n)=(p-1)(q-1)$；
2. 选 $e$ 与 $\varphi(n)$ 互素，公开 $(n,e)$；
3. 求 $d$ 使 $ed\equiv1\pmod{\varphi(n)}$，私钥是 $d$；
4. 加密 $c=m^e\bmod n$，解密 $m=c^d\bmod n$。

**玩具例**：$p=5,q=11$，$n=55$，$\varphi=40$，取 $e=3$，则 $d=27$（$3\cdot27=81\equiv1$）。加密 $m=2$：$c=2^3=8$。解密 $8^{27}\bmod55=2$。

安全性依赖“大整数分解很难”；$p,q$ 一旦泄露，$\varphi(n)$ 可算，$d$ 就能求。

## 常见错误

1. **同余除法**：不能随便约去因子；只有与模数互素时才能除。
2. **欧拉定理条件**：$\gcd(a,n)=1$ 不能省。
3. **RSA 指数算错**：$d$ 是模 $\varphi(n)$ 的逆，不是模 $n$。
4. **小素数玩具例当真实安全**：$n=55$ 一秒钟就能分解。

## 练习

1. 用欧几里得算法求 $\gcd(252,105)$，并写成 $252x+105y$。
2. 求 $7^{-1}\pmod{19}$。
3. 用费马小定理计算 $2^{100}\bmod{13}$。
4. 在 RSA 玩具例 $p=3,q=7,e=5$ 中，求 $d$，并加解密 $m=2$。

{{< details "练习提示" >}}
1. $252=2\cdot105+42$，$105=2\cdot42+21$，$42=2\cdot21+0$；$\gcd=21$，回代求系数。
2. 解 $7x\equiv1\pmod{19}$；$7\cdot11=77\equiv1$。
3. $2^{12}\equiv1$，$100=12\cdot8+4$，算 $2^4$。
4. $n=21$，$\varphi=12$，$5d\equiv1\pmod{12}$，$d=5$。
{{< /details >}}

---

**对应教材**：*Mathematics for Computer Science* 数论相关章节（Number Theory）。官方教材与视频见 [MIT 6.042J](https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-spring-2015/)；本读本为原创中文整理。
