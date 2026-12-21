## 学习目标 {.unnumbered}

本课将讨论两个不同的主题：

1. 预白化，作为解释 CCF 的辅助手段；
2. 干预分析（intervention analysis），即分析某种干预对一个时间序列过程所产生的影响。

完成本课后，你应当能够：

1. 知道何时以及如何进行预白化，以帮助识别 x 的哪些滞后可以预测 y
2. 识别并解释干预效应的各种模式
3. 估计干预效应

## 9.1 预白化：解释 CCF 的辅助手段 {.unnumbered}

这里考虑的基本问题是构造滞后回归，即利用 x 变量（包括滞后 0）的滞后值以及 y 变量自身的滞后值，来预测当前时刻的 y 变量。第 8 课介绍了作为模型识别辅助工具的 CCF（互相关函数）。一个困难在于，CCF 会受到 x 变量的时间序列结构以及 x 与 y 序列随时间可能具有的任何“共同”趋势的影响。

应对这一困难的一种策略称为“预白化”（pre-whitening）。步骤如下：

1. 为 x 变量确定一个时间序列模型，并保存该模型的残差。
2. 使用 x 变量的模型（采用第 1 步估计的系数）对 y 变量序列进行滤波。在这一步中，我们求出观测的 y 值与基于 x 变量模型的“估计”y 值之间的差异。
3. 考察第 1 步的残差与第 2 步滤波后的 y 值之间的 CCF。该 CCF 可用于识别滞后回归中可能包含的项。

这一策略源于如下事实：当输入序列（比如 $w_t$）是“白噪声”时，$w_t$ 与 $z_t$（$w_t$ 的滞后值的线性组合）之间 CCF 的模式很容易识别（也容易推导）。上面的第 1 步把输入序列变成了“白噪声”序列。从概念上说，第 2 步的出发点是 y 序列 = x 序列的线性组合。如果把 x 序列“变换”为白噪声（其 ARIMA 模型的残差），就应当对等式两边施加同样的变换，以在某种意义上保持相等关系。

并不一定要为 x 找到完全精确的模型；我们只希望接近“白噪声”输入的情形。为简单起见，一些分析人员只对 x 考虑 AR 模型（可以包含差分），因为用 AR 系数对 y 变量进行滤波比用 MA 系数容易得多。

预白化只用于帮助我们识别 x 的哪些滞后可能预测 y。从 CCF 中识别出可能的模型之后，再使用原始变量估计滞后回归。

预白化的替代策略包括：

- 考察原始变量的 CCF——这有时有效
- 使用一阶差分或以时间作为预测变量的线性回归对序列去趋势

**例 9.1** 本例的数据是模拟的。x 序列按“真实”参数 $\phi_1 = 0.7$ 的 ARIMA(1,1,0) 过程模拟，误差方差为 1，样本量 $n = 200$。y 序列由 $y_t = 15 + 0.8x_{t-3} + 1.5x_{t-4}$ 决定。为使数据更接近现实，本应在 y 中加入随机误差，但为了确保结果清晰，我们省略了这一步。对于样本数据，我们应该能够识别出 x 的滞后 3 和滞后 4 是 y 的预测变量。

下面是模拟的 x 与 y 序列的 CCF。我们无法从中得到任何信息。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l09-fig-9-1.png" alt="图 9.1：模拟 x 与 y 序列的 CCF" caption="图 9.1：模拟 x 与 y 序列的 CCF" >}}

#### 步骤 1 {.unnumbered}

我们为 x 序列确定一个（可能是近似的）ARIMA 模型。采用通常的步骤：在本例中，x 序列的 ACF 没有衰减到 0，表明序列非平稳，因此应尝试一阶差分。一阶差分的 ACF 与 PACF 显示出典型的 AR(1) 模式，因此应尝试 ARIMA(1,1,0)。

对于模拟数据，ARIMA(1,1,0) 的 AR(1) 系数估计为 $\widehat{\phi}_1 = 0.7445$。

估计的模型可以写成 $\left(1 - 0.7445B\right)\left(1 - B\right)\left(x_t - \mu\right) = w_t$。

这种形式把 AR(1) 多项式与一阶差分应用于 x 变量。

#### 步骤 2 {.unnumbered}

使用 x 的模型对 y 序列进行滤波。

不必考虑均值，因为相关不受均值水平的影响。因此，我们把滤波后的 y 计算为

$$\left(1 - 0.7445B \right) \left(1 - B \right) y_{t} = \left(1 - 1.7445B + 0.7445B^{2} \right)y_{t}$$

在刚给出的式子中，x 的 AR(1) 多项式与一阶差分被应用于 y 序列。执行这一操作的 R 命令为：

```r
newpwy = filter(y, filter = c(1,-1.7445,.7445), sides =1)
```

#### 步骤 3 {.unnumbered}

对于模拟数据，下图是预白化后的 x 与滤波后的 y 的 CCF。预白化后的 x = x 的 ARIMA(1,1,0) 模型残差。我们看到滞后 3 和 4 处有清晰的尖峰。因此，应尝试把 $x_{t-3}$ 与 $x_{t-4}$ 作为 $y_t$ 的预测变量。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l09-fig-9-2.png" alt="图 9.2：预白化后的 x 与滤波后的 y 的 CCF" caption="图 9.2：预白化后的 x 与滤波后的 y 的 CCF" >}}

### 例 9.1 的 R 代码 {.unnumbered}

下面是本例的 R 代码。代码包含所有步骤，包括序列的模拟，以及在完成模型识别之后对滞后回归的估计。若进行新的模拟，`filter` 命令必须修改，因为新样本的 AR 系数会不同。

```r
x = arima.sim(list(order = c(1,1,0), ar = 0.7), n = 200) #Generates random data from ARIMA(1,1,0). This will generate a new data set for each call.
z = ts.intersect(x, lag(x,-3), lag(x,-4)) #Creates a matrix z with columns, xt, xt-3, and xt-4
y = 15+0.8*z[,2]+1.5*z[,3] #Creates y from lags 3 and 4 of randomly generated x
ccf(z[,1],y,na.action = na.omit) #CCF between x and y

acf(x)
diff1x=diff(x,1)
acf(diff1x, na.action = na.omit)
pacf(diff1x, na.action = na.omit)
ar1model = sarima(x,1,1,0)
ar1model
pwx=resid(ar1model$fit)
newpwy = filter(y, filter = c(1,-1.7445,.7445), sides =1)
ccf (pwx,newpwy,na.action=na.omit)
```

> **注意！** `na.action = na.omit` 会忽略将 y 的各行与 x 的滞后对齐时所产生的数据集中的缺失值。打印 `head(newpwy)` 可以看到缺失值被列为 NA。如果你使用 `arima` 而不是 `sarima`，则必须用 `pwx = ar1model$residuals` 来获取残差。

### CCF 模式 {.unnumbered}

一般而言，我们试图识别 x 和 y 的哪些滞后可能预测 y。以下按模式逐一描述一些典型的、在滞后 d 处出现峰值的情形，并在每个模式中列出对应的回归项。注意，CCF 中平滑渐弱的模式表明，应当把 $y_{t-1}$，甚至可能还有 $y_{t-2}$，连同 x 的滞后项一起使用。

##### 模式 1 示例 {.unnumbered}

在滞后 d 处以及可能 d 之后的其余滞后处出现非零值，没有特定模式；其他滞后处的相关接近 0。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l09-pattern-1.png" alt="图：CCF 模式 1 示例" caption="图：CCF 模式 1 示例" >}}

**X**：滞后 d，可能还有 x 的其他滞后项

**Y**：无 y 的滞后项

##### 模式 2 示例 {.unnumbered}

从滞后 d 开始，相关呈指数衰减；滞后 d 之前的滞后处，相关接近 0。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l09-pattern-2.png" alt="图：CCF 模式 2 示例" caption="图：CCF 模式 2 示例" >}}

**X**：滞后 d，$x_{t-d}$

**Y**：滞后 1，$y_{t-1}$

##### 模式 3 示例 {.unnumbered}

从滞后 d 开始出现没有特定模式的非零相关，但随后在 x 的最后一个所用滞后处开始指数衰减；滞后 d 之前的滞后处，相关接近 0。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l09-pattern-3.png" alt="图：CCF 模式 3 示例" caption="图：CCF 模式 3 示例" >}}

**X**：滞后 d，$x_{t-d}$，可能还有 x 的其他滞后项。

**Y**：滞后 1，$y_{t-1}$

##### 模式 4 示例 {.unnumbered}

从滞后 d 开始出现正弦形模式，并向 0 衰减；滞后 d 之前的滞后处，相关接近 0。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l09-pattern-4.png" alt="图：CCF 模式 4 示例" caption="图：CCF 模式 4 示例" >}}

**X**：滞后 d，$x_{t-d}$

**Y**：滞后 1 和 2，$y_{t-1}, y_{t-2}$

##### 模式 5 示例 {.unnumbered}

从滞后 d 开始出现没有特定模式的非零相关，但随后在 x 的最后一个所用滞后处开始正弦形模式，并向 0 衰减；滞后 d 之前的滞后处，相关接近 0。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l09-pattern-5.png" alt="图：CCF 模式 5 示例" caption="图：CCF 模式 5 示例" >}}

**X**：滞后 d，$x_{t-d}$，可能还有 x 的其他滞后项。

**Y**：滞后 1 和 2，$y_{t-1}, y_{t-2}$

> **注意！** 这些模式只适用于 CCF 显示出清晰尖峰的情形。换言之，如有必要，必须先对 x 的一个合理 ARIMA 模型的残差与滤波后的 y 作预白化，并显示它们之间的互相关。因此，我们的模型识别策略可以是：1. 考察原始数据的 CCF；2. 如果不清楚，就为 x 确定一个时间序列模型，并求出残差；3. 预白化；4. 考察预白化后的 x 与滤波后的 y 的 CCF。

#### 传递函数 {.unnumbered}

“传递函数”一词适用于这样的模型：我们用 y 和 x 两者的过去滞后（可能还包括滞后 0）来预测 y，同时也对 x 和误差建模。若要对序列结束之后的未来作预测，可以先利用 x 的模型预测 x，然后在预测未来的 y 时使用预测出的 x。

## 9.2 干预分析 {.unnumbered}

假设在时刻 $t = T$（T 是已知的），对某个时间序列进行了干预。这里所说的干预，是指对程序、法律或政策等作出旨在改变序列 $x_t$ 取值的变化。我们希望估计干预在多大程度上改变了该序列（如果确有改变的话）。例如，假设某地区对其公路实施了新的最高限速，并希望了解新限速对事故率产生了多大影响。

时间序列中的干预分析，是指在假定序列 $x_t$ 在干预前后具有相同 ARIMA 结构的情况下，分析干预后序列的均值水平如何变化。

#### 总体干预模型 {.unnumbered}

假设无干预时，观测序列 $x_t$ 的 ARIMA 模型为

$$x_t - \mu = \dfrac{\Theta(B)}{\Phi(B)}w_t$$

其中对误差序列 $w_t$ 有通常的假设。

$\Theta(B)$ 是通常的 MA 多项式，$\Phi(B)$ 是通常的 AR 多项式。

令 $z_t$ = 时刻 $t$ 归因于干预的变化量。按照定义，在时刻 T（干预时刻）之前 $z_t = 0$。在时刻 T 之后，$z_t$ 可能为 0，也可能不为 0。

那么，包含干预效应的总体模型可以写成

$$x_t - \mu = z_t + \dfrac{\Theta(B)}{\Phi(B)}w_t$$

**例 9.2** 下面是一个模拟 MA(2) 模型的图：在时刻 $t = 100$ 的“干预点”之前，均值为 $\mu = 60$。对于 $t \ge 100$ 的时刻，我们在序列中加了 10。在实践中，任务是确定序列变化的幅度与模式。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l09-fig-9-3.png" alt="图 9.3：在 t = 100 处加入常数变化的模拟 MA(2) 序列" caption="图 9.3：在 t = 100 处加入常数变化的模拟 MA(2) 序列" >}}

### 干预效应的可能模式（$z_t$ 的模式） {.unnumbered}

干预在 $t \ge T$（干预点）之后对序列取值的影响可能有几种模式。下面给出四种可能的模式：

#### 模式 1 {.unnumbered}

均值水平的永久性常数变化：时刻 T 之后的每个值都加上（或减去）一个固定量。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l09-fig-9-4.png" alt="图 9.4：均值水平的永久性常数变化" caption="图 9.4：均值水平的永久性常数变化" >}}

#### 模式 2 {.unnumbered}

均值水平的短暂常数变化：可能在一个或多个时期出现暂时变化，此后干预不再有效应。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l09-fig-9-5.png" alt="图 9.5：均值水平的短暂常数变化" caption="图 9.5：均值水平的短暂常数变化" >}}

#### 模式 3 {.unnumbered}

逐渐增加或减少到新的均值水平：所加入（或减去）的量可能逐渐增大，并最终稳定在一个新的水平（相对于“干预前”的水平）。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l09-fig-9-6.png" alt="图 9.6：逐渐变化到新的均值水平" caption="图 9.6：逐渐变化到新的均值水平" >}}

#### 模式 4 {.unnumbered}

先发生初始变化，随后逐渐回到无变化状态：序列的取值可能立即发生变化，但时刻 T 之后对每个值所加入或减去的量会随时间趋于 0。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l09-fig-9-7.png" alt="图 9.7：初始变化后逐渐回到无变化状态" caption="图 9.7：初始变化后逐渐回到无变化状态" >}}

### 模式的模型 {.unnumbered}

$z_t$ = 时刻 $t$ 归因于干预的变化量。

假设 $I_t$ 是一个指示变量，使得 $t \ge T$ 时 $I_t = 1$，$t < T$ 时 $I_t = 0$。

#### 模式 1 {.unnumbered}

常数永久变化。时刻 T 之后等于量 $\delta_0$ 的常数变化可以简单地写成

$$z_t = \delta_0I_t.$$

> **注意！** 当 $t \ge T$ 时 $z_t = \delta_0$，当 $t < T$ 时 $z_t = 0$。系数 $\delta_0$ 将用数据估计。

#### 模式 2 {.unnumbered}

在干预时刻 T 之后持续 d 个时期的暂时（常数）变化，可以用干预效应模型

$$z_t = \delta_0 \left(1 - B^{d} \right) I_t.$$

来描述。

或者，可以重新定义指示变量，使 $T \le t \le T + d - 1$ 时 $I_t = 1$，其他所有 $t$ 时 $I_t = 0$。此时使用模型 $z_t = \delta_0I_t$。

在这种干预效应下，$T \le t \le T + d - 1$ 时 $z_t = \delta_0$，其他所有 $t$ 时 $z_t = 0$。同样，系数 $\delta_0$ 将用数据估计。

> **译校注：** 原页在重新定义指示变量时写作 $T \le t \le T+d$，并在随后断言该范围内 $z_t=\delta_0$；这与前面的 $z_t=\delta_0(1-B^d)I_t$（其中 $t\ge T$ 时 $I_t=1$）以及“持续 $d$ 个时期”不一致：$(1-B^d)I_t$ 在 $t=T,\ldots,T+d-1$ 这 $d$ 个时期取 1，而包含两端点的 $T\le t\le T+d$ 共 $d+1$ 个时期。译文为保持同一模型与“持续 $d$ 个时期”的含义，将上述两处范围统一改为 $T\le t\le T+d-1$。

#### 模式 3 {.unnumbered}

逐渐增强并最终趋于稳定的效应可以写成：

$$z_t = \dfrac{\delta_0}{1-\omega_1B}I_t,$$

其中 $t \ge T$ 时 $I_t = 1$，$t < T$ 时 $I_t = 0$。假定 $\lvert\omega_1\rvert < 1$。

这等价于 $z_t = \omega_1z_{t-1} + \delta_0I_t$。

当 $t < T$ 时，$z_t = 0$。

当 $t \ge T$ 时，$I_t = 1$，所以 $z_t = \omega_1z_{t-1} + \delta_0$。由于 $\lvert\omega_1\rvert < 1$，可以继续用 $\omega_1$ 与 $\delta_0$ 把每个过去的 $z_t$ 表示为几何级数，从而得到：

$$z_t = \dfrac{\delta_0 (1-\omega_1^{t-T+1})}{1-\omega_1}.$$

系数 $\omega_1$ 与 $\delta_0$ 将用数据估计。

#### 模式 4 {.unnumbered}

立即发生变化并最终回到 0 的情形可以建模如下：

$$z_t = \dfrac{\delta_0}{1-\omega_1B}P_t,$$

其中 $t = T$ 时 $P_t = 1$，否则 $P_t = 0$。假定 $\lvert\omega_1\rvert < 1$。

这等价于 $z_t = \omega_1z_{t-1} + \delta_0 P_t$。

当 $t < T$ 时，$z_t = 0$。

当 $t = T$ 时，$z_{t-1} = 0$ 且 $P_t = 1$，所以 $z_t = \delta_0$。

当 $t \ge T+1$ 时，$P_t = 0$，所以 $z_t = \omega_1z_{t-1}$。

系数 $\omega_1$ 与 $\delta_0$ 将用数据估计。

### 估计干预效应 {.unnumbered}

总体模型有两部分需要估计——序列的基本 ARIMA 模型和干预效应。人们提出了几种方法。一种方法包括以下步骤：

1. 使用干预点之前的数据确定序列的 ARIMA 模型。
2. 使用该 ARIMA 模型预测干预之后时期的数值。
3. 计算干预后实际值与预测值之间的差异。
4. 考察第 3 步的差异，以确定干预效应的模型。

第 4 步之后的做法取决于可用的软件。如果有合适的程序，就可以使用全部数据估计将序列的 ARIMA 模型与干预模型结合起来的总体模型；否则，可能只能使用上面第 4 步的差异来估计干预的幅度与性质。

**例 9.3** 北卡罗来纳州高速公路死亡率，$n = 86$ 个月的月度数据。从第 71 个月开始，最高限速从每小时 70 英里降至每小时 55 英里。死亡率按每 1 亿英里行驶里程的高速公路死亡人数计算。下面给出时间序列图。序列的后半部分（红色）是限速改变后的死亡率。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l09-fig-9-8.png" alt="图 9.8：北卡罗来纳州高速公路死亡率（n = 86 个月）" caption="图 9.8：北卡罗来纳州高速公路死亡率（n = 86 个月）" >}}

使用时刻 $t = 1, \ldots, 70$ 的数据（限速降低之前），我们拟合了一个 ARIMA $(2, 1, 0) \times (1, 1, 0)_{12}$ 模型。

```text
Coefficients:
```

```text
       ar1        ar2       sar1 
-0.8141540 -0.6461357 -0.3716987 
```

```text

Standard Errors:
```

```text
      ar1       ar2      sar1 
0.1081235 0.1118717 0.1278402 
```

```text

sigma^2 estimated as: 0.5834119 
```

```text

Log-likelihood: -67.04154 
```

```text
AIC: 142.0831 
```

然后使用该模型预测 $t = 71, \ldots, 86$ 的数值，并将预测值与干预期间的实际值进行比较。接下来的两幅图中，第一幅显示“之后”时期的预测值与实际值对比，第二幅显示二者之差。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l09-fig-9-9.png" alt="图 9.9：限速改变后实际值与预测值的比较（黑色为实际值，红色为预测值）" caption="图 9.9：限速改变后实际值与预测值的比较（黑色为实际值，红色为预测值）" >}}

{{< reader-figure src="courseforge/time-series-analysis/tsa-l09-fig-9-10.png" alt="图 9.10：干预期间实际值与预测值之差" caption="图 9.10：干预期间实际值与预测值之差" >}}

很难准确判断平均的干预模式。常数均值变化可能足以描述这一情形。干预期间实际值与预测值之差的平均值为 -0.7168515。
