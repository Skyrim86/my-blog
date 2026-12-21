## 学习目标 {.unnumbered}

本课讨论谱密度的估计。

完成本课学习后，你应当能够：

1. 非参数地估计谱密度（Daniell 核与修正 Daniell 核）
2. 识别并解释带宽
3. 参数地估计谱密度

## 12.1 估计谱密度 {.unnumbered}

前面我们讨论了周期图（periodogram），它是一个函数/图形，显示时间序列中周期成分的信息。任何时间序列都可以表示为以基本（谐波）频率 $j/n$（$j = 1, 2, \ldots, n/2$）振荡的余弦波与正弦波之和。周期图给出各频率在解释时间序列变异方面的相对强度信息。

周期图是某个总体函数的样本估计，该函数称为谱密度（spectral density），它是对总体平稳时间序列的频域刻画。谱密度是时间序列的频域表示，与自协方差（autocovariance）的时域表示直接相关。本质上，谱密度与自协方差函数包含相同的信息，只是以不同的方式表达。

> **复习提示！**
>
> 自协方差是自相关的分子。自相关等于自协方差除以方差。

假定 $\gamma(h)$ 是某个平稳过程的自协方差函数，$f(\omega)$ 是同一过程的谱密度。按上一句的记号，h = 时间滞后，$\omega$ = 频率。

自协方差与谱密度具有以下关系：

$$
\gamma(h) = \int_{-1/2}^{1/2} e^{2\pi i \omega h} f(\omega) d \omega, \text{ and}
$$

$$
f(\omega) = \sum_{h=-\infty}^{h=\infty} \gamma(h) e^{-2\pi i \omega h}
$$

用高等微积分的语言来说，自协方差与谱密度是一对傅里叶变换对。我们不必担心这里的微积分细节，而将重点放在谱密度的估计——序列的频域刻画——上。这里列出傅里叶变换方程，只是为了说明序列的时域表示与频域表示之间存在直接联系。

从数学上说，谱密度对负频率和正频率都有定义。然而，由于该函数的对称性，并且它在 −1/2 到 +1/2 之外的范围具有重复模式，我们只需关注 0 到 +1/2 之间的频率。

“总”积分谱密度等于序列的方差。因此，某一频率区间内的谱密度可以看作这些频率所解释的方差量。

#### 谱密度的估计方法 {.unnumbered}

原始周期图是对总体谱密度的粗略样本估计。该估计之所以“粗略”，部分原因在于周期图只使用离散的基本谐波频率，而谱密度定义在连续频率范围上。

周期图估计谱密度的一个可能改进是用中心移动平均对它进行平滑。还可以用锥化（tapering）方法进行额外的“平滑”，这类方法使序列（在时间上的）两端权重小于数据中心处的权重。本课不讨论锥化。感兴趣的读者可以参看教材第 4.4 节以及各种互联网资源。

平滑周期图的另一种方法是参数估计方法，它基于这样一个事实：任何平稳时间序列都可以用某个阶数的 AR 模型来近似（尽管阶数可能很高）。在这种方法中，先找到一个合适的 AR 模型，然后将该估计出的 AR 模型的谱密度作为谱密度的估计。

#### 平滑方法（谱密度的非参数估计） {.unnumbered}

平滑周期图的常用方法有一个听起来很难的复杂名称。事实上，它不过是一个中心移动平均过程，可能带有若干修正。对于时间序列，参数为 m 的 Daniell 核是一个中心移动平均，它通过对时刻 $t-m$ 到 $t+m$（含端点）之间的所有值取平均，在时刻 $t$ 产生一个平滑值。例如，m = 2 时 Daniell 核的平滑公式为

$$
\widehat{x}_t= \dfrac{x_{t-2}+x_{t-1}+x_t + x_{t+1}+x_{t+2}}{5}
$$

在 R 中，m = 2 时 Daniell 核的权重系数可以用命令 `kernel("daniell", 2)` 生成。结果为

```text
Daniell(2) 
coef[-2] = 0.2
coef[-1] = 0.2
coef[ 0] = 0.2
coef[ 1] = 0.2
coef[ 2] = 0.2
```

`coef[ ]` 的下标指相对于时刻 $t$ 的平均中心的时间差。因此，本情形中的平滑公式为

$$
\widehat{x}_t= 0.2x_{t-2} + 0.2x_{t-1} +0.2x_t + 0.2x_{t+1} +0.2x_{t+2},
$$

这与上面给出的公式相同。

修正 Daniell 核使平均中的两个端点获得内部点权重的一半。对于 m = 2 的修正 Daniell 核，平滑为

$$
\begin{aligned}\widehat{x}_t &= \dfrac{x_{t-2}+2x_{t-1}+2x_t + 2x_{t+1} + x_{t+2}}{8}\\ &= 0.125x_{t-2} +0.25x_{t-1}+0.25x_t+0.25x_{t+1}+0.125x_{t+2}\end{aligned}
$$

在 R 中，命令 `kernel("modified.daniell", 2)` 将列出刚才使用的权重系数。

Daniell 核或修正 Daniell 核都可以做卷积（重复），使平滑再次作用于已平滑的值。这会通过更宽的时间区间上的平均产生更广泛的平滑。例如，若要对 m = 2 的 Daniell 核所得到的平滑值再次重复 m = 2 的 Daniell 核，公式为

$$
\widehat{\widehat{x}}_t= \dfrac{\widehat{x}_{t-2}+\widehat{x}_{t-1}+\widehat{x}_t +\widehat{x}_{t+1}+\widehat{x}_{t+2}}{5}
$$

这是对时刻 $t$ 前后两个时间单位以内的平滑值取平均。

在 R 中，命令 `kernel("daniell",c(2,2))` 将给出在两遍平滑中 m 均为 2 的卷积 Daniell 核对原始数据值加权平均时所用的系数。结果为

```text
Daniell(2,2) 
coef[-4] = 0.04
coef[-3] = 0.08
coef[-2] = 0.12
coef[-1] = 0.16
coef[ 0] = 0.20
coef[ 1] = 0.16
coef[ 2] = 0.12
coef[ 3] = 0.08
coef[ 4] = 0.04
```

它生成平滑公式

$$
\widehat{\widehat{x}}_t = 0.04x_{t-4} + 0.08x_{t-3} +0.12x_{t-2} +0.16x_{t-1} +0.20x_t +0.16x_{t+1} +0.12x_{t+2} +0.08x_{t+3}+0.04x_{t+4}.
$$

也可以对端点权重较小的修正方法做卷积。命令 `kernel("modified.daniell",c(2,2))` 给出以下系数：

```text
mDaniell(2,2) 
coef[-4] = 0.01563
coef[-3] = 0.06250
coef[-2] = 0.12500
coef[-1] = 0.18750
coef[ 0] = 0.21875
coef[ 1] = 0.18750
coef[ 2] = 0.12500
coef[ 3] = 0.06250
coef[ 4] = 0.01563
```

因此，中心值比未修正的 Daniell 核中加权略重。

当我们平滑周期图时，我们是在一个频率区间而不是时间区间上进行平滑。记住，周期图是在基本频率 $\omega_j= j/n for j = 1, 2, \ldots, n/2.$ 处确定的。令 $I(\omega_j)$ 表示频率 $\omega_j= j/n$ 处的周期图值。当我们使用参数为 m 的 Daniell 核平滑周期图时，平滑值 $\widehat{I}(\omega_j)$ 是频率范围 $(j-m)/n$ 到 $(j+m)/n$ 内周期图值的加权平均。

#### 带宽 {.unnumbered}

在 $(j-m)/n$ 到 $(j+m)/n$ 的范围内，有 $L = 2m+1$ 个基本频率值，这正是用于平滑的取值区间。平滑周期图的带宽（bandwidth）定义为

$$
B_\omega = \dfrac{L}{n}
$$

带宽衡量的是用于平滑周期图的频率区间的宽度。

当平滑中使用不等权重时，带宽的定义需要修正。将频率 $\omega_j= j/n$ 处的平滑周期图值记为

$$
\widehat{I}(\omega_j) = \sum^{+m}_{k=-m}h_k I \left(\omega_j + \frac{k}{n}\right).
$$

$h_k$ 是平滑中使用的、可能不等的权重。于是带宽公式修正为

$$
B_\omega = \dfrac{L_h}{n} = \dfrac{1/\sum h^2_k}{n}
$$

实际上，这个公式对等权重也适用。

带宽应当足以平滑我们的估计；但如果使用的带宽过大，就会把周期图过度平滑，从而看不到重要的峰值。在实践中，通常需要尝试若干次才能找到给出适当平滑的带宽。

带宽主要取决于平滑中所平均的数值个数。换言之，Daniell 核的 m 参数以及核是否做卷积（重复）都会影响带宽。

> **注意！**
>
> R 在其图形中报告的带宽与用上述公式计算出的值不一致。

### R 代码 {.unnumbered}

在 R 中，用 Daniell 核对周期图进行平均/平滑，可以通过两个命令完成。第一个命令定义一个 Daniell 核，第二个命令生成平滑后的周期图。

例如，假设观测到的序列名为 x，我们希望用 m = 4 的 Daniell 核平滑周期图。命令为

```r
k = kernel("daniell", 4)
mvspec(x, k, log="no") #mvspec is part of the astsa library
```

第一条命令创建平滑所需的权重系数，并把它们存入名为 k 的向量。（把它叫作 k 是任意的，也可以叫任何名字。）第二条命令要求基于 x 的周期图给出谱密度估计，使用存储在 k 中的权重系数，并且图形采用普通尺度而非对数尺度。

如果希望做卷积，可以把 kernel 命令改成类似

```r
k = kernel("daniell", c(4,4)) 
```

得到修正 Daniell 核有两种可能的方法。可以修改 kernel 命令，让它引用 `modified.daniell` 而不是 “daniell”；也可以跳过 kernel 命令，而在 `mvspec` 命令中使用 spans 参数。

spans 参数给出所需修正 Daniell 核的长度（= 2m+1）。例如，m = 4 的修正 Daniell 核长度为 L = 2m+1 = 9，因此可以使用命令

```r
mvspec(x, spans=9, log="no")
```

若要在每一遍中使用 m = 4 修正 Daniell 核并做两遍，可以使用

```r
mvspec(x, spans=c(9,9), log="no")
```

**例 12.1** 本示例使用鱼类补充量（recruitment）序列，该序列在教材中多处出现，包括第 4 章的若干处。该序列由南半球某地鱼类种群数量度量的 n = 453 个月度值组成。数据在文件 recruit.dat 中（[recruit.dat](https://online.stat.psu.edu/stat510/data_files/recruit.dat)）。

原始周期图可以用以下命令创建（也可以用第 6 课给出的方法创建）。

```r
mvspec(x, log="no")
```

> **注意！**
>
> 在刚才的命令中，我们省略了给出平滑权重的参数。

原始周期图如下：

{{< reader-figure src="courseforge/time-series-analysis/tsa-l12-raw-periodogram.png" alt="图 12.1：南半球鱼类种群数量度量的原始周期图" caption="图 12.1：南半球鱼类种群数量度量的原始周期图" >}}

下一幅图是使用 m = 4 的 Daniell 核得到的平滑周期图。

> **注意！**
>
> 平滑的一个效果是，未平滑版本中的主峰现在是第二高的峰。这是因为该峰在未平滑版本中非常尖锐，当我们把它与周围若干值一起平均时，其高度就降低了。

```text
Bandwidth: 0.018 | Degrees of Freedom: 16.11 | split taper: 0% 
```

{{< reader-figure src="courseforge/time-series-analysis/tsa-l12-daniell-m4-periodogram.png" alt="图 12.2：使用 m = 4 的 Daniell 核平滑后的周期图" caption="图 12.2：使用 m = 4 的 Daniell 核平滑后的周期图" >}}

下一幅图是在每一遍中都使用 m = 4 的 Daniell 核、共两遍得到的平滑周期图。注意它比前一幅更加平滑。

```text
Bandwidth: 0.025 | Degrees of Freedom: 22.98 | split taper: 0% 
```

{{< reader-figure src="courseforge/time-series-analysis/tsa-l12-daniell-m4-two-pass-periodogram.png" alt="图 12.3：每遍使用 m = 4 的 Daniell 核平滑两遍后的周期图" caption="图 12.3：每遍使用 m = 4 的 Daniell 核平滑两遍后的周期图" >}}

为了查明两个主要峰值的位置，可以把 mvspec 的输出赋给一个名称，然后将其列出。例如，

```r
specvalues = mvspec(x, k, log="no")
specvalues$details
```

你可以在输出中查找峰值出现的频率。频率与谱密度估计值分别列出，但顺序相同。找出谱密度的最大值，然后找到相应的频率。

这里，第一个峰位于频率约 .0229 处。与该周期相关的周期（月数）= 1/.0229 = 44 个月。第二个峰出现在频率约 0.083333 处，相应的周期 = 1/.08333 = 12 个月。第一个峰与厄尔尼诺天气效应有关，第二个峰是通常的 12 个月季节效应。

下面两条命令将把垂直虚线加到（估计的）谱密度图上，位置大约在峰值密度所在处。

```r
abline(v=1/44, lty="dotted")
abline(v=1/12, lty = "dotted")
```

得到的图形如下：

```text
Bandwidth: 0.025 | Degrees of Freedom: 22.98 | split taper: 0% 
```

{{< reader-figure src="courseforge/time-series-analysis/tsa-l12-two-pass-periodogram-peak-lines.png" alt="图 12.4：两遍平滑周期图及两个峰值位置处的垂直虚线" caption="图 12.4：两遍平滑周期图及两个峰值位置处的垂直虚线" >}}

我们已经平滑得足够多了；不过为了演示，下一幅图是

```r
mvspec(x, spans=c(13,13), log="no")
```

的结果。这里每次使用长度为 $L = 13$（因此 m = 6）的修正 Daniell 核做两遍。图形稍微更平滑一些，但幅度不大。顺便指出，峰值所在位置与紧接上图完全相同。

```text
Bandwidth: 0.038 | Degrees of Freedom: 34.2 | split taper: 0% 
```

{{< reader-figure src="courseforge/time-series-analysis/tsa-l12-modified-daniell-m6-two-pass-periodogram.png" alt="图 12.5：每遍使用长度 L = 13（m = 6）的修正 Daniell 核平滑两遍后的周期图" caption="图 12.5：每遍使用长度 L = 13（m = 6）的修正 Daniell 核平滑两遍后的周期图" >}}

平滑过度当然是可能的。假设我们使用总长度为 73（m = 36）的修正 Daniell 核，命令为

```r
mvspec(x, spans=73, log="no")
```

结果如下。峰值消失了！

```text
Bandwidth: 0.151 | Degrees of Freedom: 136.85 | split taper: 0% 
```

{{< reader-figure src="courseforge/time-series-analysis/tsa-l12-modified-daniell-m36-periodogram.png" alt="图 12.6：过度平滑的周期图（修正 Daniell 核总长度 L = 73，即 m = 36）" caption="图 12.6：过度平滑的周期图（修正 Daniell 核总长度 L = 73，即 m = 36）" >}}

### 谱密度的参数估计 {.unnumbered}

谱密度估计的平滑方法称为非参数方法，因为它不对潜在的时间序列过程使用任何参数模型。另一种方法是参数方法，即找到序列的最佳拟合 AR 模型，然后绘制该模型的谱密度。这种方法得到如下定理的支持：任何时间序列过程的谱密度都可以用某个（可能阶数较高的）AR 模型的谱密度来近似。

在 R 中，谱密度的参数估计可以很容易地用命令/函数 `spec.ar` 完成。像 `spec.ar(x, log="no")` 这样的命令会让 R 完成全部工作。同样，为了识别峰值，可以把 `spec.ar` 的结果赋给一个名称，例如 `specvalues=spec.ar(x, log ="no")`。

对于鱼类补充量的例子，得到下图。

> **注意！**
>
> 所绘制的密度是 AR(13) 模型的密度。我们当然可以为这些数据找到更简约的 ARIMA 模型。这里只是用该模型的谱密度来近似观测序列的谱密度。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l12-ar13-spectral-density.png" alt="图 12.7：AR(13) 模型的谱密度估计图" caption="图 12.7：AR(13) 模型的谱密度估计图" >}}

估计出的谱密度的外观与前面大致相同。估计的厄尔尼诺峰位于略有不同的位置——频率约为 0.024，对应的周期约为 1/.024 ≈ 42 个月。

#### 去趋势 {.unnumbered}

在进行谱分析之前，应当先对序列去趋势。趋势会在低频处造成非常强的谱密度，以至于其他峰都看不到了。默认情况下，R 命令 `mvspec` 使用线性趋势模型进行去趋势。也就是说，谱密度是用回归残差来估计的，其中 y 变量 = 观测数据，x 变量 = $t$。如果存在其他类型的趋势，例如二次趋势，那么可以先做多项式回归去趋势，再考察估计的谱密度。

> **注意！**
>
> R 命令 `spec.ar` 默认不进行去趋势。

#### 平滑器对原始数据的应用 {.unnumbered}

注意，这里描述的平滑器也可以应用于原始数据。Daniell 核及其修正形式不过是移动平均（或加权移动平均）平滑器。
