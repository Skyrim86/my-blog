## 概述 {.unnumbered}

本周将讨论若干主题，为接下来几周全面学习 ARIMA 时间序列模型作准备。本周的主题包括移动平均（moving average，MA）模型、偏自相关以及记号约定。

### 学习目标 {.unnumbered}

1. 识别并解释 MA(q) 模型
2. 从 ACF 中区分 MA 项
3. 解释偏自相关函数（PACF）
4. 通过同时考察 ACF 与 PACF 来区分 AR 项与 MA 项
5. 识别并写出 AR、MA 与 ARMA 多项式

## 2.1 移动平均模型（MA 模型） {.unnumbered}

称为 ARIMA 模型的时间序列模型可以包含自回归项和/或移动平均项。在第 1 周，我们了解到：对于变量 $x_t$，时间序列模型中的自回归项是 $x_t$ 的一个滞后值。例如，滞后 1 期的自回归项是 $x_{t-1}$（乘以一个系数）。本课定义移动平均项。

时间序列模型中的移动平均项是一个过去的误差（乘以一个系数）。

令 $w_t \overset{iid}{\sim} N(0, \sigma^2_w)$，即 $w_t$ 独立同分布，每一个都服从均值为 0、方差相同的正态分布。

**一阶移动平均**模型，记为 MA(1)，为：

$$x_t = \mu + w_t +\theta_1w_{t-1}$$

**二阶移动平均**模型，记为 MA(2)，为：

$$x_t = \mu + w_t +\theta_1w_{t-1}+\theta_2w_{t-2}$$

**$q$ 阶移动平均**模型，记为 MA(q)，为：

$$x_t = \mu + w_t +\theta_1w_{t-1}+\theta_2w_{t-2}+\dots + \theta_qw_{t-q}$$

> **注意！** 许多教材与软件在 $\theta$ 项前定义负号。这并不改变模型的一般理论性质，但会改变估计系数值的代数符号，以及 ACF 与方差公式中（未平方的）$\theta$ 项的符号。你需要核对所用软件使用正号还是负号，才能正确写出估计模型。R 在其底层模型中使用正号，我们这里也同样使用正号。

### MA(1) 模型时间序列的理论性质 {.unnumbered}

- 均值为 $E(x_t)=\mu$
- 方差为 $Var(x_t)= \sigma^2_w(1+\theta^2_1)$
- 自相关函数（ACF）为：
  $$\rho_1=\dfrac{\theta_1}{1+\theta^2_1}, \text{ and } \rho_h = 0 \text{ for } h\ge 2$$

> **注意！** 理论 ACF 中唯一*非零的值出现在滞后 1 期*。其余所有自相关均为 0。因此，样本 ACF 若仅在滞后 1 期出现显著自相关，就提示可能存在 MA(1) 模型。

有兴趣的同学可在附录中看到这些性质的证明。

**例 2.1** 设 MA(1) 模型为 $x_t=10+w_t+.7w_{t-1}$，其中 $w_t \overset{iid}{\sim} N(0,1)$。于是系数 $\theta_1=0.7$。理论 ACF 为：

$$\rho_1 = \dfrac{0.7}{1+0.7^2} = 0.4698, \text{ and } \rho_h = 0 \text{ for all lags } h \ge 2$$

该 ACF 的图如下：

```r
acfma1=ARMAacf(ma=c(0.7), lag.max=10) # 10 lags of ACF for MA(1) with theta1 = 0.7
lags=0:10 #creates a variable named lags that ranges from 0 to 10.
plot(lags,acfma1,xlim=c(1,10), ylab="r",type="h", main = "ACF for MA(1) with theta1 = 0.7")
abline(h=0) #adds a horizontal axis to the plot 
```

{{< reader-figure src="courseforge/time-series-analysis/tsa-l02-fig-2-1-ma1-theoretical-acf.png" alt="图 2.1：$\\theta_1=0.7$ 时 MA(1) 模型的理论 ACF 图" caption="图 2.1：$\\theta_1=0.7$ 时 MA(1) 模型的理论 ACF 图" >}}

刚才展示的图是 $\theta_1=0.7$ 时 MA(1) 模型的理论 ACF。在实践中，样本通常不会呈现如此清晰的模式。我们使用 R，按模型 $x_t=10+w_t+.7w_{t-1}$（其中 $w_t \overset{iid}{\sim} N(0,1)$）模拟了 n = 100 个样本值。该模拟所得样本数据的时间序列图如下。从这张图中看不出太多信息。

```r
set.seed(321)  # Set the seed for reproducibility
xc=arima.sim(n=150, list(ma=c(0.7))) #Simulates n = 150 values from MA(1)
x=xc+10 # adds 10 to make mean = 10. Simulation defaults to mean = 0.
plot(x,type="b", main="Simulated MA(1) data")
```

{{< reader-figure src="courseforge/time-series-analysis/tsa-l02-fig-2-2-simulated-ma1-ts.png" alt="图 2.2：模拟的 MA(1) 数据时间序列图" caption="图 2.2：模拟的 MA(1) 数据时间序列图" >}}

模拟数据的样本 ACF 如下。我们看到滞后 1 处有一个“尖峰”，滞后大于 1 的取值总体上不显著。注意，样本 ACF 并不完全符合底层 MA(1) 模型的理论模式，即滞后 1 以上的所有自相关都等于零。不同的样本会得到略有不同的样本 ACF，但很可能具有相同的总体特征。

```r
acf(x, xlim=c(1,10), main="ACF for simulated sample data") 
```

{{< reader-figure src="courseforge/time-series-analysis/tsa-l02-fig-2-3-simulated-ma1-acf.png" alt="图 2.3：模拟 MA(1) 样本数据的样本 ACF" caption="图 2.3：模拟 MA(1) 样本数据的样本 ACF" >}}

### MA(2) 模型时间序列的理论性质 {.unnumbered}

对于 MA(2) 模型，理论性质如下：

- **均值**为 $E(x_t)=\mu$
- **方差**为 $Var(x_t)=\sigma^2_w(1+\theta^2_1+\theta^2_2)$
- **自相关函数（ACF）** 为：
  $$\rho_1 = \dfrac{\theta_1+\theta_1\theta_2}{1+\theta^2_1 +\theta^2_2}, \text{ } \rho_2 = \dfrac{\theta_2}{1+\theta^2_1 +\theta^2_2}, \text{ and } \rho_h = 0 \text{ for } h \ge 3$$

> **注意！**
>
> 理论 ACF 中仅有的非零值出现在滞后 1 与滞后 2。更高滞后的自相关均为 0。因此，若样本 ACF 在滞后 1 和滞后 2 具有显著自相关，而在更高滞后处不显著，则提示可能存在 MA(2) 模型。

**例 2.2** 考虑 MA(2) 模型 $x_t=10+w_t+.5w_{t-1}+.3w_{t-2}$，其中 $w_t \overset{iid}{\sim} N(0,1)$。系数为 $\theta_1=0.5$ 和 $\theta_2=0.3$。由于这是 MA(2) 模型，理论 ACF 只在滞后 1 与滞后 2 处有非零值。

两个非零自相关的值为：

$$\rho_1 = \dfrac{0.5+0.5 \times 0.3}{1+0.5^2 +0.3^2} = 0.4851 \text{ and } \rho_2 = \dfrac{0.3}{1+0.5^2 +0.3^2}= 0.2239$$

理论 ACF 的图如下：

```r
acfma2=ARMAacf(ma=c(0.5,0.3), lag.max=10)
lags=0:10
plot(lags,acfma2,xlim=c(1,10), ylab="r",type="h", main = "ACF for MA(2) with theta1 = 0.5,theta2=0.3")
abline(h=0)
xc=arima.sim(n=150, list(ma=c(0.5, 0.3)))
```

{{< reader-figure src="courseforge/time-series-analysis/tsa-l02-fig-2-4-ma2-theoretical-acf.png" alt="图 2.4：$\\theta_1=0.5$、$\\theta_2=0.3$ 时 MA(2) 模型的理论 ACF" caption="图 2.4：$\\theta_1=0.5$、$\\theta_2=0.3$ 时 MA(2) 模型的理论 ACF" >}}

几乎总是如此，样本数据不会表现得与理论完全一致。我们对模型 $x_t=10+w_t+.5w_{t-1}+.3w_{t-2}$（其中 $w_t \overset{iid}{\sim} N(0,1)$）模拟了 n = 150 个样本值。数据的时间序列图如下。与 MA(1) 样本数据的时间序列图一样，从图中看不出太多信息。

```r
set.seed(123)  # Set the seed for reproducibility 
x=10+arima.sim(n=150, list(ma=c(0.5, 0.3))) 
plot(x, type="b", main = "Simulated MA(2) Series")
```

{{< reader-figure src="courseforge/time-series-analysis/tsa-l02-fig-2-5-simulated-ma2-ts.png" alt="图 2.5：模拟的 MA(2) 序列" caption="图 2.5：模拟的 MA(2) 序列" >}}

模拟数据的样本 ACF 如下。这种模式在 MA(2) 模型可能有用的情形中很典型：滞后 1 和滞后 2 处有两个统计显著的“尖峰”，其他滞后处的取值则不显著。注意，由于抽样误差，样本 ACF 并未与理论模式完全一致。

```r
acf(x, xlim=c(1,10), main="ACF for simulated MA(2) Data")
```

{{< reader-figure src="courseforge/time-series-analysis/tsa-l02-fig-2-6-simulated-ma2-acf.png" alt="图 2.6：模拟 MA(2) 数据的样本 ACF（$\\theta_1=0.5$、$\\theta_2=0.3$）" caption="图 2.6：模拟 MA(2) 数据的样本 ACF（$\\theta_1=0.5$、$\\theta_2=0.3$）" >}}

### 一般 MA(q) 模型的 ACF {.unnumbered}

一般地，MA(q) 模型的一个性质是：前 $q$ 个滞后处存在非零自相关，而所有滞后大于 $q$ 的自相关均为 0。

#### MA(1) 模型中 $\theta_1$ 取值与 $\rho_1$ 之间对应关系的非唯一性 {.unnumbered}

在 MA(1) 模型中，对任意 $\theta_1$ 的取值，其倒数 $1/\theta_1$ 会给出相同的：

$$\rho_1 = \dfrac{\theta_1}{1+\theta^2_1}$$

例如，取 $\theta_1=+0.5$，再取 $\theta_1=1/(0.5)=2$，两种情况下都会得到 $\rho_1=0.4$。

为了满足一项称为**可逆性**（invertibility）的理论限制，我们约束 MA(1) 模型的参数绝对值小于 1。在上面的例子中，$\theta_1 = 0.5$ 是允许的参数值，而 $\theta_1 = 1/0.5 = 2$ 则不被允许。

#### MA 模型的可逆性 {.unnumbered}

若一个 MA 模型在代数上等价于一个收敛的无穷阶 AR 模型，则称该 MA 模型是**可逆的**（invertible）。这里“收敛”是指，随着向过去时间回溯，AR 系数递减至 0。

可逆性是编写进时间序列软件的一种约束，用来估计含有 MA 项的模型的系数。它不是我们在数据分析中去检验的事项。关于 MA(1) 模型可逆性约束的更多信息见附录。

> **高等理论注记！**
>
> 对于具有给定 ACF 的 MA(q) 模型，可逆模型只有一个。可逆性的必要条件是：$\theta$ 系数的取值使得方程 $1+\theta_1y+\cdots+\theta_qy^q=0$ 关于 $y$ 的解全部位于单位圆之外。

（译校注：原页此处将方程写作 $1-\theta_1y-\cdots-\theta_qy^q=0$；按本课采用的 MA 多项式 $\Theta(B)=1+\theta_1B+\cdots+\theta_qB^q$，可逆性要求 $1+\theta_1y+\cdots+\theta_qy^q=0$ 的根全部位于单位圆之外。原页符号与所采用的约定不符，译文已按该定义更正。）

### 示例的 R 代码 {.unnumbered}

在例 1 中，我们绘制了模型 $x_t=10+w_t+.7w_{t-1}$ 的理论 ACF，然后从该模型模拟了 n = 150 个值，并绘制了模拟数据的样本时间序列图与样本 ACF。用于绘制理论 ACF 的 R 命令为：

```r
acfma1=ARMAacf(ma=c(0.7), lag.max=10) # 10 lags of ACF for MA(1) with theta1 = 0.7
lags=0:10 #creates a variable named lags that ranges from 0 to 10.
plot(lags,acfma1,xlim=c(1,10), ylab="r",type="h", main = "ACF for MA(1) with theta1 = 0.7")
abline(h=0) #adds a horizontal axis to the plot 
```

第一条命令确定 ACF，并将其存入名为 `acfma1` 的对象（名字由我们选定）。

绘图命令（第 3 条命令）把滞后 1 到 10 的滞后值与相应的 ACF 值画出来。`ylab` 参数为 y 轴添加标签，“main” 参数为图形添加标题。

若要查看 ACF 的数值，只需使用命令 `acfma1`。

模拟与绘图由以下命令完成：

```r
xc=arima.sim(n=150, list(ma=c(0.7))) #Simulates n = 150 values from MA(1)
x=xc+10 # adds 10 to make mean = 10. Simulation defaults to mean = 0.
plot(x,type="b", main="Simulated MA(1) data")
acf(x, xlim=c(1,10), main="ACF for simulated sample data") 
```

在例 2 中，我们绘制了模型 $x_t=10+w_t+0.5w_{t-1}+0.3w_{t-2}$ 的理论 ACF，然后从该模型模拟了 n = 150 个值，并绘制了模拟数据的样本时间序列图与样本 ACF。所用的 R 命令为：

（译校注：原页此处将滞后项排作 $w_t-1$；据上下文及紧随其后的 R 代码 `ma=c(0.5,0.3)`，应为 $w_{t-1}$。译文已补下标并规范小数写法。）

```r
acfma2=ARMAacf(ma=c(0.5,0.3), lag.max=10)
acfma2
lags=0:10
plot(lags,acfma2,xlim=c(1,10), ylab="r",type="h", main = "ACF for MA(2) with theta1 = 0.5,theta2=0.3")
abline(h=0)
xc=arima.sim(n=150, list(ma=c(0.5, 0.3)))
x=xc+10
plot(x, type="b", main = "Simulated MA(2) Series")
acf(x, xlim=c(1,10), main="ACF for simulated MA(2) Data")
```

### 附录：MA(1) 性质的证明 {.unnumbered}

供有兴趣的同学参考，下面给出 MA(1) 模型理论性质的证明。

***一阶移动平均模型***记为 MA(1)，即 $x_t=\mu+w_t+\theta_1w_{t-1}$，其中 $w_t \overset{iid}{\sim} N(0,\sigma^2_w)$。

**均值**：$E(x_t)=E(\mu + w_t +\theta_1 w_{t-1} ) = \mu + 0 + (\theta_1)(0) = \mu$

**方差**：$\text{Var}(x_t) = \text{Var} (\mu + w_t + \theta_1 w_{t-1}) = 0 + \text{Var}(w_t) + \text{Var}(\theta_1w_{t-1}) = \sigma^2_w + \theta^2_1\sigma^2_w = (1+\theta^2_1)\sigma^2_w$

**ACF**：考虑 $x_t$ 与 $x_{t-h}$ 之间的协方差。它就是 $E(x_t-\mu)(x_{t-h}-\mu)$，等于

$$\begin{align}&E[(w_t + \theta_1w_{t-1})(w_{t-h}+\theta_1w_{t-h-1})]\\ &= E[w_tw_{t-h} + \theta_1w_{t-1}w_{t-h} +\theta_1w_tw_{t-h-1}+\theta^2_1 w_{t-1}w_{t-h-1}]\end{align}$$

当 $h=1$ 时，上述表达式等于 $\theta_1 \sigma_w^2$。对任意 $h \ge 2$，上述表达式等于 0。原因在于，根据 $w_t$ 相互独立的定义，对任意 $k\ne j$ 有 $E(w_k w_j)=0$。此外，因为 $w_t$ 的均值为 0，有 $E(w_k^2)=E(w_j^2)=\sigma_w^2$。

（译校注：原页此处误排为“对任意 $k\ne j$ 有 $E(w_k w_k)=0$”以及“$E(w_k w_k)=E(w_j^2)=\sigma_w^2$”，与独立同分布白噪声的假设不符；前式应为 $E(w_k w_j)=0$，后式应为 $E(w_k^2)=E(w_j^2)=\sigma_w^2$。译文已更正下标。）

对于时间序列，

$$\rho_h = \dfrac{\text{Covariance for lag h}}{\text{Variance}}$$

应用这一结果即可得到上面给出的 ACF。

#### 可逆性约束 {.unnumbered}

可逆 MA 模型是指能够写成一个收敛的无穷阶 AR 模型的 MA 模型，其中 AR 系数在向无限久远的过去回溯时收敛至 0。下面以 MA(1) 模型演示可逆性。

MA(1) 模型可以写为 $x_t-\mu=w_t+\theta_1 w_{t-1}$。

若令 $z_t=x_t-\mu$，则 MA(1) 模型为

$$\begin{align} \tag{1} z_t = w_t +\theta_1w_{t-1}. \end{align}$$

在时刻 $t-1$，模型为 $z_{t-1}=w_{t-1}+\theta_1 w_{t-2}$，整理可得

$$\begin{align} \tag{2} w_{t-1} = z_{t-1}-\theta_1w_{t-2} \end{align}$$

然后将关系式 (2) 代入方程 (1) 中的 $w_{t-1}$

$$\begin{align} \tag{3} z_t = w_t +\theta_1(z_{t-1}-\theta_1w_{t-2}) = w_t +\theta_1z_{t-1} -\theta_1^2w_{t-2} \end{align}$$

（译校注：原页此处末项排作 $-\theta^2w_{t-2}$，漏了下标 $1$；按上一行代入展开应为 $-\theta_1^2w_{t-2}$，与紧接着的下一式一致。译文已补下标。）

在时刻 $t-2$，方程 (2) 变为

$$\begin{align} \tag{4} w_{t-2} = z_{t-2}-\theta_1w_{t-3} \end{align}$$

然后将关系式 (4) 代入方程 (3) 中的 $w_{t-2}$

$$\begin{align}z_t &= w_t +\theta_1 z_{t-1}-\theta^2_1w_{t-2}\\ &= w_t + \theta_1z_{t-1} -\theta^2_1(z_{t-2}-\theta_1w_{t-3})\\ &= w_t +\theta_1z_{t-1} -\theta_1^2z_{t-2}+\theta^3_1w_{t-3}\end{align}$$

若无限地继续这一过程，就得到无穷阶 AR 模型

$$z_t = w_t +\theta_1 z_{t-1} - \theta^2_1z_{t-2} +\theta^3_1z_{t-3}-\theta^4_1z_{t-4}+\dots$$

> **注意！**
>
> 然而，若 $|\theta_1|\ge 1$，当我们向过去回溯时，乘在 $z$ 各滞后项上的系数会（无限地）增大。为避免这种情况，需要 $|\theta_1|<1$。这就是 MA(1) 模型可逆的条件。

#### 无穷阶 MA 模型 {.unnumbered}

在第 3 周，我们将看到 AR(1) 模型可以转换为无穷阶 MA 模型：

$$x_t -\mu = w_t +\phi_1w_{t-1}+\phi^2_1w_{t-2} + \dots + \phi^k_1 w_{t-k} +\dots = \sum_{j=0}^{\infty} \phi^j_1w_{t-j}$$

这种对过去白噪声项求和的表示称为 AR(1) 的**因果表示**（causal representation）。换言之，$x_t$ 是一种特殊类型的 MA，具有向过去无限延伸的项。这称为无穷阶 MA，或 MA($\infty$)。有限阶 MA 是无穷阶 AR，而任何有限阶 AR 都是无穷阶 MA。

回顾第 1 课，我们曾指出平稳 AR(1) 的一个要求是 $|\phi_1|< 1$。下面利用因果表示计算 $\text{Var}(x_t)$。

$$\begin{aligned}
\text{Var}(x_t) &= \text{Var}\left(\sum_{j=0}^{\infty} \phi_1^j w_{t-j}\right)
= \sum_{j=0}^{\infty}\text{Var}(\phi_1^j w_{t-j})
= \sum_{j=0}^{\infty}\phi_1^{2j}\sigma_w^2 \\
&= \sigma_w^2 \sum_{j=0}^{\infty}\phi_1^{2j}
= \frac{\sigma_w^2}{1-\phi_1^2}.
\end{aligned}$$

（译校注：原页此式将后续等式与求和一并排在 $\operatorname{Var}(\cdot)$ 的括号内，括号层次有误；上面按方差运算的每一步重新排版了括号，未改变原页最终结论 $\sigma_w^2/(1-\phi_1^2)$。）

最后一步用到几何级数的基本结论，它要求 $|\phi_1|<1$；否则级数发散。

## 2.2 偏自相关函数（PACF） {.unnumbered}

一般地，偏相关是一种条件相关。它是在假定已知并考虑另一组变量取值的条件下，两个变量之间的相关。例如，考虑一个回归背景，其中 y 是响应变量，$x_1$、$x_2$ 和 $x_3$ 是预测变量。y 与 $x_3$ 之间的偏相关，是在同时考虑 y 和 $x_3$ 各自与 $x_1$、$x_2$ 的关系之后，确定的二者之间的相关。

在回归中，这种偏相关可以通过对两个不同回归的残差求相关得到：

1. 用 $x_1$ 和 $x_2$ 预测 y 的回归。
2. 用 $x_1$ 和 $x_2$ 预测 $x_3$ 的回归。基本上，我们是在把 y 与 $x_3$ 中不能被 $x_1$、$x_2$ 预测的“部分”求相关。

更正式地说，可将刚才描述的偏相关定义为

$$\dfrac{\text{Covariance}(y, x_3|x_1, x_2)}{\sqrt{\text{Variance}(y|x_1, x_2)\text{Variance}(x_3| x_1, x_2)}}$$

> **注意！** 这也是回归模型参数的解释方式。想一想下列两个回归模型解释上的差别：
>
> $$y = \beta_0 + \beta_1x^2 \text{ and } y = \beta_0+\beta_1x+\beta_2x^2$$

在第一个模型中，$\beta_1$ 可解释为 $x^2$ 与 y 之间的线性依存关系。在第二个模型中，$\beta_2$ 则解释为在**已经**考虑 x 与 y 之间依存关系之后，$x^2$ 与 y 之间的线性依存关系。

对于时间序列，$x_t$ 与 $x_{t-h}$ 之间的偏自相关定义为：在给定 $x_{t-h+1}, \ldots, x_{t-1}$（即位于时刻 $t$ 与 $t-h$ 之间的观测集合）的条件下，$x_t$ 与 $x_{t-h}$ 之间的条件相关。

- 一阶偏自相关定义为等于一阶自相关。
- 二阶（滞后）偏自相关为

  $$\dfrac{\text{Covariance}(x_t, x_{t-2}| x_{t-1})}{\sqrt{\text{Variance}(x_t|x_{t-1})\text{Variance}(x_{t-2}|x_{t-1})}}$$

  这是相隔两个时间单位的取值在已知中间取值的条件下的相关。（顺便指出，在平稳序列中，分母中的两个方差彼此相等。）
- 三阶（滞后）偏自相关为

  $$\dfrac{\text{Covariance}(x_t, x_{t-3}| x_{t-1}, x_{t-2})}{\sqrt{\text{Variance}(x_t|x_{t-1},x_{t-2})\text{Variance}(x_{t-3}|x_{t-1},x_{t-2})}}$$

依此类推，对任意滞后均可定义。

通常，估计偏自相关时会用到与多元分布协方差矩阵有关的矩阵运算。

### 关于 PACF 与 ACF 模式的一些有用事实 {.unnumbered}

**识别 AR 模型通常最好使用 PACF。**

对于 AR 模型，理论 PACF 在超过模型阶数之后“截尾”。“截尾”的意思是，从理论上说，超过该点后的偏自相关都等于 0。换句话说，非零偏自相关的个数给出了 AR 模型的阶数。这里“模型的阶数”是指用作预测变量的 x 的最大滞后。

### 示例 {.unnumbered}

在第 1.2 节中，我们为全球每年震级大于 7.0 级的地震次数的时间序列识别出一个 AR(1) 模型。该序列的样本 PACF 如下。注意，滞后 1 期的值在统计上显著，而其余所有滞后处的偏自相关均不显著。这提示这些数据可能适合 AR(1) 模型。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l02-fig-2-7-quakes-pacf.png" alt="图 2.7：地震序列的样本 PACF" caption="图 2.7：地震序列的样本 PACF" >}}

**识别 MA 模型通常最好使用 ACF，而不是 PACF。**

对于 MA 模型，理论 PACF 不会截尾，而是以某种方式向 0 拖尾衰减。MA 模型更清晰的模式体现在 ACF 中。ACF 只会在模型所涉及的滞后处出现非零自相关。

第 2.1 节给出了一个模拟 MA(1) 序列的如下样本 ACF。注意，滞后 1 期的自相关在统计上显著，而随后所有自相关均不显著。这提示该数据可能适合 MA(1) 模型。

> **理论注记！**
>
> 模拟所用的模型为 $x_t=10+w_t+0.7w_{t-1}$。理论上，滞后 1 期的自相关为 $\theta_1 / (1+\theta_1^2) = .7/(1+.7^2) = .4698$，其余所有滞后的自相关均为 0。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l02-fig-2-8-simulated-ma1-acf.png" alt="图 2.8：模拟 MA(1) 数据的样本 ACF" caption="图 2.8：模拟 MA(1) 数据的样本 ACF" >}}

第 2.1 节中 MA(1) 模拟所依据的底层模型为 $x_t=10+w_t+0.7w_{t-1}$。该模型的理论 PACF（偏自相关）如下。注意，该模式逐渐向 0 拖尾衰减。

```r
ma1pacf = ARMAacf(ma = c(.7),lag.max = 36, pacf=TRUE)
plot(ma1pacf,type="h", main = "Theoretical PACF of MA(1) with theta = 0.7") 
```

{{< reader-figure src="courseforge/time-series-analysis/tsa-l02-fig-2-9-ma1-theoretical-pacf.png" alt="图 2.9：$\\theta=0.7$ 时 MA(1) 模型的理论 PACF" caption="图 2.9：$\\theta=0.7$ 时 MA(1) 模型的理论 PACF" >}}

## 2.3 记号约定 {.unnumbered}

时间序列模型（在时域中）涉及滞后项，也可能涉及用于处理趋势的差分数据。对二者都有一些有用的记号。

#### 后移算子 {.unnumbered}

将 B 写在序列取值 $x_t$ 或误差项 $w_t$ 之前，表示把该元素向后移动一个时刻。例如，

$$Bx_t = x_{t-1}$$

B 的“幂”表示重复应用后移，以向后移动与“幂”相等的时间期数。例如，

$$B^2 x_t = x_{t-2}$$

$x_{t-2}$ 表示 $x_t$ 向过去回溯两个时间单位。$B^k x_t = x_{t-k}$ 表示 $x_t$ 向过去回溯 k 个时间单位。后移算子 B 不作用于系数，因为系数是固定量，不随时间移动。例如，$B\theta_1=\theta_1$。

### AR 模型与 AR 多项式 {.unnumbered}

AR 模型可以利用包含系数与后移算子的“AR 多项式”紧凑地表示。令 p 表示模型中 AR 项的最大阶数（滞后）。AR 多项式的一般形式为

$$\Phi(B) = 1-\phi_1B- \dots - \phi_p B^p$$

利用 AR 多项式，AR 模型的一种写法是

$$\Phi(B)x_t = \delta + w_t$$

**例 2.3** 考虑 AR(1) 模型 $x_t=\delta+\phi_1x_{t-1}+w_t$，其中 $w_t \overset{iid}{\sim} N(0,\sigma_w^2)$。对于 AR(1) 模型，最大滞后为 1，因此 AR 多项式为

$$\Phi(B) = 1-\phi_1B$$

模型可以写为

$$(1-\phi_1B)x_t = \delta + w_t$$

为检验其正确性，可将左边展开得

$$x_t - \phi_1x_{t-1} = \delta +w_t$$

然后将 $-\phi_1x_{t-1}$ 移到右边，得到

$$x_t = \delta + \phi_1x_{t-1}+w_t$$

AR(2) 模型为 $x_t = \delta + \phi_1x_{t-1}+\phi_2x_{t-2}+w_t$。也就是说，$x_t$ 是 $x$ 在前两个滞后处取值的线性函数。AR(2) 模型的 AR 多项式为

$$\Phi(B) = 1-\phi_1B-\phi_2B^2$$

AR(2) 模型可以写成 $(1-\phi_1B-\phi_2B^2)x_t = \delta + w_t$，或者写成 $\Phi(B)x_t = \delta + w_t$，并额外说明 $\Phi(B) = 1-\phi_1B-\phi_2B^2$。

AR(p) 模型为 $x_t = \delta + \phi_1x_{t-1}+\phi_2x_{t-2}+ \cdots + \phi_p x_{t-p} + w_t$，其中 $\phi_1, \phi_2, \ldots, \phi_p$ 是常数，且可能大于 1。（回顾 AR(1) 模型中 $|\phi_1| < 1$。）这里 $x_t$ 是 $x$ 在前 $p$ 个滞后处取值的线性函数。

AR 多项式的简写记号为 $\Phi(B)$，一般 AR 模型可以写成 $\Phi(B)x_t = \delta + w_t$。当然，还必须在旁边某处说明模型的阶数。

### MA 模型 {.unnumbered}

MA(1) 模型 $x_t = \mu + w_t + \theta_1 w_{t-1}$ 可以写为 $x_t = \mu + (1+\theta_1B)w_t$。像 $1+\theta_1B$ 这样的因子称为 MA 多项式，记为 $\Theta(B)$。

MA(2) 模型定义为 $x_t = \mu + w_t + \theta_1 w_{t-1} + \theta_2 w_{t-2}$，可以写为 $x_t = \mu + (1+\theta_1B+\theta_2B^2)w_t$。这里，MA 多项式为 $\Theta(B) = (1+\theta_1B+\theta_2B^2)$。

一般地，MA 多项式为 $\Theta(B) = (1+\theta_1B+\dots +\theta_qB^q)$，其中 $q$ 表示模型中 MA 项的最大阶数（滞后）。

一般地，MA 模型可写为 $x_t - \mu = \Theta(B)w_t$。

### 同时含有 AR 项与 MA 项的模型 {.unnumbered}

同时涉及 AR 项与 MA 项的模型可以写为 $\Phi(B)(x_t-\mu) = \Theta(B)w_t$，甚至可以写为

$$(x_t-\mu) = \dfrac{\Theta(B)}{\Phi(B)}w_t$$

> **注意！** 许多教材与软件用负号而不是上面的正号来定义 MA 多项式。这不会改变模型的性质，也不会改变模型对某个样本的总体拟合效果，只会改变 MA 系数的代数符号。务必检查所用软件如何定义 MA 多项式。例如，MA(1) 多项式是 $1+\theta_1B$ 还是 $1-\theta_1B$？

### 差分 {.unnumbered}

通常用差分来处理以趋势和/或季节性形式出现的非平稳性。

差分 $x_{t}-x_{t-1}$ 可以表示为 $\left(1-B\right)X_{t}$。

差分的另一种记号是

$$\nabla = 1-B$$

因此

$$\nabla x_t = (1-B)x_t = x_t-x_{t-1}$$

下标定义滞后等于该下标的差分。例如，

$$\nabla_{12}x_t = x_t - x_{t-12}$$

这类差分常用于呈现季节性的月度数据。其思想是：与上一年同月相比的差分，平均而言对一年中的各个月份可能大致相同。

上标表示将差分重复指定的次数。例如，

$$\nabla^2 x_t = (1-B)^2x_t = (1-2B+B^2)x_t = x_t -2x_{t-1}+x_{t-2}$$

用文字说，这就是对一阶差分再取一阶差分。
