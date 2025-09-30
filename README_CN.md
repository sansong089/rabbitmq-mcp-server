# RabbitMQ MCP 服务器

[English Version](./README.md) | 中文版

一个用于 Cline 的 RabbitMQ 维护服务器，通过 MCP (Model Context Protocol) 协议提供 RabbitMQ 的管理工具。

## 🚀 安装与配置

### 📋 系统要求

- **Node.js**: 16.0 或更高版本
- **RabbitMQ Server**: 启用管理插件

### 📦 安装步骤

```bash
# 克隆项目
git clone https://github.com/your-repo/rabbitmq-mcp-server.git
cd rabbitmq-mcp-server

# 安装依赖
npm install

# 构建项目
npm run build
```

### ⚙️ 配置

#### Claude Desktop

在 `claude_desktop_config.json` 中添加：

```json
{
  "mcpServers": {
    "rabbitmq-mcp-server": {
      "command": "node",
      "args": ["C:\\path\\to\\your\\rabbitmq-mcp-server\\build\\index.js"],
      "env": {
        "RABBITMQ_HOST": "localhost",
        "RABBITMQ_PORT": "15672",
        "RABBITMQ_USER": "guest",
        "RABBITMQ_PASS": "guest",
        "RABBITMQ_VHOST": "/"
      }
    }
  }
}
```

#### Cline

在 Cline MCP 设置中添加：

```json
{
  "mcpServers": {
    "rabbitmq-mcp-server": {
      "command": "node",
      "args": ["/path/to/your/rabbitmq-mcp-server/build/index.js"],
      "env": {
        "RABBITMQ_HOST": "localhost",
        "RABBITMQ_PORT": "15672",
        "RABBITMQ_USER": "guest",
        "RABBITMQ_PASS": "guest",
        "RABBITMQ_VHOST": "/"
      }
    }
  }
}
```

**注意**：请将路径替换为构建项目后 `build/index.js` 文件的实际路径。

### ✅ 验证

设置完成后，让AI助手列出可用工具。您应该看到以RabbitMQ相关的工具，如`get_cluster_status`、`list_queues`、`create_queue`等。

## 🎯 适用场景

本项目专为 **Cline + Claude** 环境设计，让您能够在聊天界面中直接管理 RabbitMQ，无需打开浏览器或使用命令行工具。

## 🔧 开发和构建

### 安装依赖
```bash
npm install
```

### 构建项目
```bash
npm run build
```

### 开发模式
```bash
npm run watch
```

### 测试连接
```bash
npm run inspector
```

## 🛠️ 功能特性

### 🏗️ 集群管理
- `get_cluster_status` - 获取集群状态信息

### 📋 队列管理
- `list_queues` - 列出队列
- `create_queue` - 创建队列
- `delete_queue` - 删除队列

### 🔄 交换机管理
- `list_exchanges` - 列出交换机
- `create_exchange` - 创建交换机
- `get_exchange` - 获取交换机信息
- `delete_exchange` - 删除交换机

### 🔗 绑定管理
- `list_bindings` - 列出绑定
- `create_binding` - 创建绑定
- `delete_binding` - 删除绑定

### 🏠 虚拟主机管理
- `list_vhosts` - 列出虚拟主机
- `create_vhost` - 创建虚拟主机
- `delete_vhost` - 删除虚拟主机

### 👥 用户管理
- `list_users` - 列出用户
- `create_user` - 创建用户
- `delete_user` - 删除用户

### 🔌 连接管理
- `list_connections` - 列出连接

### 📨 消息操作
- `publish_message` - 发布消息
- `consume_message` - 消费消息

## ⚙️ 在 Cline 中使用

### 基本查询（无需批准）
- 查看队列：`列出所有队列`
- 查看交换机：`列出所有交换机`
- 查看用户：`列出所有用户`

### ⚠️ 修改操作（需要手动批准）

**重要提醒：** 所有修改和删除操作都需要您的手动确认！AI 助手不会自动执行这些操作。

#### 创建操作
- 创建队列：`创建一个名为 test-queue 的队列`
- 创建用户：`创建一个用户名为 admin 的用户`
- 创建交换机：`创建一个 direct 类型的交换机`

#### 删除操作
- 删除队列：`删除名为 test-queue 的队列`
- 删除用户：`删除用户名为 guest 的用户`
- 删除交换机：`删除名为 test-exchange 的交换机`

##  项目设计理念

### 简单为先，无权限限制

本项目采用极简设计：

- ✅ **无额外权限控制**：所有操作通过 MCP 协议管理
- ✅ **安装简单**：无需复杂配置，开箱即用
- ✅ **使用便捷**：直接在聊天中操作 RabbitMQ

这让 RabbitMQ 管理变得像聊天一样自然！

### 安全性考虑

- 所有修改操作需要用户手动批准
- 建议在受信任的网络环境中使用
- 生产环境建议增加额外的安全措施

## 📋 环境要求

- **Node.js**: 16.0 或更高版本
- **RabbitMQ Server**: 启用管理插件
- **Cline**: 支持 MCP 协议

## 🤝 贡献指南

欢迎提交 Issue 和 Pull Request！

## ⚠️ 重要免责声明

**特别警告：修改删除操作绝对不得授权给AI助手自动执行**

**请仔细阅读以下条款：**

1. **使用限制**
   - 本软件仅供学习、开发和测试使用
   - 请勿在未经授权的生产环境中使用

2. **风险提示**
   - 使用者需自行承担所有操作后果
   - 包括但不限于数据丢失、服务中断等风险

3. **安全警告**
   - **修改删除操作绝对不得授权给AI助手自动执行**
   - 所有破坏性操作必须经过人工确认和审核
   - 具有Confluence管理权限的操作可能导致严重的安全风险
   - 请在安全可控的环境中运行

4. **免责条款**
   - 本项目按"原样"提供，不提供任何明示或暗示的保证
   - 作者不对使用本软件造成的任何损害承担责任

**使用前请确保您已理解并接受以上条款。**

---

[English Version](./README.md) | [回到顶部](#rabbitmq-mcp-服务器)
