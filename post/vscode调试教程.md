---
title: VScode调试教程
date: 2026-02-04
tags: [MacOS开发, 教程]
categories: [计算机技术, 教程, MacOS开发]
cover: /image/photo/VScode/cover.png
---

大家好，我是Gin。Vscode的调试问题想必困扰了很多人，其实原理很简单，今天我就来做一个C语言调试的详细教程。希望看了我的教程之后可以帮助到大家。

# Clang调试方法

## Clang单文件调试

#### 下载CodeLLDB插件
首先第一步，我们需要在Vscode的插件商店中去下载一个叫做**CodeLLDB**的插件。
如下图所示
![CodeLLDB](/image/photo/VScode/codelldb.png)
#### 写一个简单程序
我们先写一个简单的程序
main.c
```C
#include <stdio.h>
int main()
{
    int num1 = 0;
    int num2 = 0;
    scanf("%d %d", &num1, &num2);
    printf("--START--\n");
    printf("%d %d\n", num1, num2);
    printf("--END--\n");
    return 0;
}
```
#### 简单程序介绍
好的，这是一个非常简单的C程序。这个程序中给定了两个变量，再通过 **scanf()** 读取数，随后在通过 **printf()** 打印出来。我添加了 **printf("--START--\n");** 和 **printf("--END--\n");** 是为了更直观的反应出输出程序的开始和结束。

#### 调试前准备工作
接下来就可以开始我们的调试了
![调试按钮](/image/photo/VScode/main1.png)
首先我们先按一下右上角的按钮，点击调试C/C++文件
随后便会出现让你选择调试配置的页面，我们选择 **Clang 构建和调试活动文件** 即可。
![Clang构建和调试活动文件](/image/photo/VScode/main2.png)
之后就会出现 **终端将被任务重用，按任意键关闭** ，没有关系我们这一步就是为了叫做 **tasks.json** 的文件，随后我们打开它。
![终端关闭报错](/image/photo/VScode/main3.png)
![tasks.json文件](/image/photo/VScode/main4.png)
我们打开了这个**tasks.json**的文件之后就会看到这么一大串我们看不懂的东西。
![tasks.json](/image/photo/VScode/tasks1.png)
没有关系这个文件我们先备用着，接下来就是关键的部分了

#### 生成一个launch.json的文件

我们点击最左边的这个按钮（我在下面的图片中有圈出来）
![按钮](/image/photo/VScode/tasks2.png)
点进去之后就可以看到**生成一个launch.json的文件**的选项，我们点击（我画线的部分）
![launch.json文件生成](/image/photo/VScode/tasks3.png )
点击**创建一个launch.json 文件**之后上端就会出现**选择调试器**这个标识，选择我CodeLLDB（我圈出来的部分）
![按CodeLLDB](/image/photo/VScode/tasks4.png)
点击**CodeLLDB**之后，**千万千万不要选择 C/C++:(lldb)启动、C/C++:(lldb)附加这些东西**千万不要。
![按CodeLLDB选择选项](/image/photo/VScode/tasks5.png)

#### 开始配置调试文件
OK，现在我们的准备工作也算是做完了，接下来我们就要开始配置调试文件了
我们先打开我们刚才生成好的**tasks.json**的文件,随后复制一下我标注出来的部分。
![复制的部分](/image/photo/VScode/tasks6.png)
复制完成之后我们再打开我们的**launch.json**文件，把我们刚才复制的内容粘贴到我做标记的部分。
![粘贴到your program](/image/photo/VScode/tasks7.png)
随后保存就可以，接下来我们还要再配置一项内容，配置完成这项内容之后我们每一次修改完源文件就不需要再重新点击调试按钮重新生成，而是直接点击运行就可以了。
那么按我的方法接下去配置，首先打开**launch.json**文件，创建一个
**preLaunchTask** (下图我标注出来的部分就是要创建这个条件的地方，注意：一定要加上双引号，在最后加上逗号)
![创建preLaunchTask](/image/photo/VScode/tasks8.png)
创建完**preLaunchTask**之后，再打开**tasks.json**文件，复制我所标记的部分
![复制c/C++生成调试文件](/image/photo/VScode/tasks9.png)
复制完成之后我们在打开**launch.json**文件，随后把我刚才复制的那部分粘贴到我标记的部分。
![粘贴c/C++生成调试文件](/image/photo/VScode/tasks10.png)
好了，这样子我们的调试文件就全部都配置完成了，接下来便可以开始调试运行我们的程序了。

#### 开始调试
我们先别着急运行，可以先添加一些断点，下面图片中每一行代码前面的红色小点点就是断点（添加断点的方法非常简单：只需要点击一下每一行代码数字前面就可以了）随后我们点击Launch边上的开始按钮（我也画红线标注了）
![添加断点并运行](/image/photo/VScode/tasks11.png)
这样子，我们的程序就被调试运行起来了也是，我们可以在下面终端处输入数字，然后点击单步调试等就可以开始调试了（我圈出来了）
![开始调试并交互](/image/photo/VScode/tasks12.png)
好的，单文件的调试方法现在已经给大家讲完了，希望大家看到这里可以有一些收获。

## Clang多文件调试
讲完了单文件调试，我现在要给大家讲一讲多文件调试了

#### 写一个简单的程序
和单文件一样，我们先写一个简单的程序
add.h
```h
#include <stdio.h>
int add(int a, int b);
```
main.c
```C
#include "add.h"
int main()
{
    int a = 0;
    int b = 0;
    scanf("%d %d", &a, &b);
    int ret = add(a, b);
    printf("%d", ret);
    return 0;
}
```
add.c
```C
int add(int a, int b)
{
    int c = a + b;
    return c;
}
```
#### 简单介绍一下程序
好了，程序写完了，我先简单介绍一下这个程序吧。首先，在add.h这个文件里放的是这个程序的所有声明（包括主函数的声明也在里面）在main.c这个文件里面定义了两个变量a,b，随后通过scanf（）输入值传到add函数中去，在通过ret来接收add函数的返回值，然后打印出来。在add.c这个文件中接收a,b的值，随后算出a + b的值然后在返回a + b的和。

#### 多文件调试前的准备工作
和单文件调试一样，我们先按一下右上角的按钮生成 **tasks.json** 的文件 **切记切记，一定要在main.c这个主函数中去按** 然后跟单文件调试一样，选择 **Clang** 就可以了。随后，程序就会发出一个报错，没有关系，我们这步只是为了生成 **tasks.json** 这个文件，我们点终止就可以了（我在下图全圈出来了）
![点终止](/image/photo/VScode/then1.png)
那么这样子我们目的达成 **tasks.json** 文件生成了，接下来我们和单文件的方法一样去创建一个 **launch.json** 的文件，（选择CodeLLDB）。同样去 **tasks.json** 中复制随后粘贴到 **launch.json** 中去，别忘了也创建一个 **preLaunchTask** 

由于是多文件调试，接下来就展示一下和单文件调试不一样的地方，我们还要在 **tasks.json** 文件中添加一下我们另外一个文件（例如：add.c）的名字，如下图所示。
![添加图片](/image/photo/VScode/then2.png)

#### 开始调试
添加完成文件之后就可以开始调试了，和单文件一样。

好了，现在VScode，Clang的调试教程到这里就全部都讲完了。

# gcc调试方法

## 配置前准备工作

#### 下载homebrew
我这里主要就是演示Mac系统的 **gcc** 下载方式。
首先我们要去安装一下 **homebrew** 这个非常好用的软件安装工具，你想要用的很多工具比如：git、gcc、python3等等都可以用homebrew的指令进行安装。

我们先去 **homebrew** 的官网下载，打开 **https://brew.sh/** 随后后复制一下我画线的部分命令。
![复制brew下载命令](/image/photo/VScode/brew1.png)
把这串命令粘贴到终端，随后就按回车
![粘贴brew命令](/image/photo/VScode/brew2.png)
随后就可以看到让你输密码的选项，注意直接输入你的开机密码，你输入的密码终端上是不显示的。
![粘贴brew命令](/image/photo/VScode/brew3.png)
输完密码之后按回车就可以看到这样子的内容，按回车继续就可以了
![按回车继续](/image/photo/VScode/brew4.png)
随后你就安装好 **homebrew** 了，但是先别着急我们还要让那homebrew被终端识别到
输入以下命令：
```bash
echo 'eval "$(/opt/homebrew/bin/brew shellenv zsh)"' >> ~/.zprofile
eval "$(/opt/homebrew/bin/brew shellenv zsh)"
```
#### 验证homebrew是否安装
我们只需要在终端中输入 **brew --version** 就可以了，输入完成之后如下图所示
![按回车继续](/image/photo/VScode/brew5.png)
现在，homebrew的安装到这里就结束了

#### 下载gcc
我们直接在终端输入 **brew install gcc** 就可以安装gcc了，安装完成后如下图所示
![输入命令安装gcc](/image/photo/VScode/gcc1.png)

#### 验证gcc是否安装
同样的我们只需要在终端中输入 **gcc --version** 如果输出与下图类似的内容就说明安装成功。
![输入命令安装gcc](/image/photo/VScode/gcc2.png)

## gcc调试
其实gcc的调试方法和clang的调试方法几乎一模一样，我们只需要改一下 **launch.json** 中的 **"preLaunchTask"** 这个选项后面的配置就可以了，下面我来介绍。

#### 生成一个tasks.json的文件
和Clang调试一样，我们需要先生成一个 **tasks.json** 的文件。如下图所示，这回我们要在 **选择调试配置** 中选择gcc - 14 构建和调试活动文件就可以了。
![生成文件](/image/photo/VScode/gcc3.png)

#### 创建launch.json的文件
接下来创建一个 **launch.json** 的文件，和clang调试的方法一样，这里就不做过多赘述。

#### 配置调试文件
我们在 **launch.json** 文件中配置完成之后,注意 **"preLaunchTask"** 这一处需要改一下，如下图所示。
![preLaunchTask](/image/photo/VScode/gcc4.png)
好了这样子调试文件配置成了。

#### 开始调试
调试无非就是加上断点，程序是怎么变化的，这里和clang的调试一样，我也就不做过多赘述。

# 声明
我在这里只是教大家一下调试的方法，并没有说明很多调试的技巧，这些技巧需要大家在学习的过程中去慢慢领悟，那么gcc、clang这两大主流编译器调试的方法到这里就给大家讲完了，感谢您的阅读。
