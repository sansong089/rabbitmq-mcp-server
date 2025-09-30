#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ErrorCode,
  ListToolsRequestSchema,
  McpError,
} from '@modelcontextprotocol/sdk/types.js';
import axios, { AxiosInstance } from 'axios';

// RabbitMQ连接配置
const RABBITMQ_HOST = process.env.RABBITMQ_HOST || 'localhost';
const RABBITMQ_PORT = process.env.RABBITMQ_PORT || '15672';
const RABBITMQ_USER = process.env.RABBITMQ_USER || 'guest';
const RABBITMQ_PASS = process.env.RABBITMQ_PASS || 'guest';
const RABBITMQ_VHOST = process.env.RABBITMQ_VHOST || '/';

// 类型定义
interface RabbitMQQueue {
  name: string;
  vhost: string;
  durable: boolean;
  auto_delete: boolean;
  messages: number;
  consumers: number;
  state: string;
}

interface RabbitMQExchange {
  name: string;
  vhost: string;
  type: string;
  durable: boolean;
  auto_delete: boolean;
}

interface RabbitMQConnection {
  name: string;
  vhost: string;
  user: string;
  state: string;
  channels: number;
}

interface RabbitMQUser {
  name: string;
  tags: string;
}

interface RabbitMQVhost {
  name: string;
  description: string;
}

class RabbitMQMaintenanceServer {
  private server: Server;
  private axiosInstance: AxiosInstance;

  constructor() {
    this.server = new Server(
      {
        name: 'rabbitmq-mcp-server',
        version: '0.1.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    // 创建RabbitMQ HTTP API客户端
    this.axiosInstance = axios.create({
      baseURL: `http://${RABBITMQ_HOST}:${RABBITMQ_PORT}/api`,
      auth: {
        username: RABBITMQ_USER,
        password: RABBITMQ_PASS,
      },
      timeout: 10000,
    });

    this.setupToolHandlers();

    // 错误处理
    this.server.onerror = (error) => console.error('[RabbitMQ MCP Error]', error);
    process.on('SIGINT', async () => {
      await this.server.close();
      process.exit(0);
    });
  }

  private setupToolHandlers() {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        // ========== 集群管理 ==========
        {
          name: 'get_cluster_status',
          description: '获取RabbitMQ集群状态',
          inputSchema: {
            type: 'object',
            properties: {},
            required: []
          },
        },

        // ========== 队列管理 ==========
        {
          name: 'list_queues',
          description: '列出指定虚拟主机下的所有队列',
          inputSchema: {
            type: 'object',
            properties: {
              vhost: {
                type: 'string',
                description: '虚拟主机名称 (默认: /)',
                default: '/'
              }
            }
          },
        },
        {
          name: 'create_queue',
          description: '创建队列',
          inputSchema: {
            type: 'object',
            properties: {
              vhost: {
                type: 'string',
                description: '虚拟主机名称 (默认: /)',
                default: '/'
              },
              name: {
                type: 'string',
                description: '队列名称'
              },
              durable: {
                type: 'boolean',
                description: '是否持久化',
                default: true
              }
            },
            required: ['name']
          },
        },
        {
          name: 'delete_queue',
          description: '删除队列',
          inputSchema: {
            type: 'object',
            properties: {
              vhost: {
                type: 'string',
                description: '虚拟主机名称 (默认: /)',
                default: '/'
              },
              name: {
                type: 'string',
                description: '队列名称'
              }
            },
            required: ['name']
          },
        },

        // ========== 交换机管理 ==========
        {
          name: 'list_exchanges',
          description: '列出指定虚拟主机下的所有交换机',
          inputSchema: {
            type: 'object',
            properties: {
              vhost: {
                type: 'string',
                description: '虚拟主机名称 (默认: /)',
                default: '/'
              }
            }
          },
        },
        {
          name: 'create_exchange',
          description: '创建交换机',
          inputSchema: {
            type: 'object',
            properties: {
              vhost: {
                type: 'string',
                description: '虚拟主机名称 (默认: /)',
                default: '/'
              },
              name: {
                type: 'string',
                description: '交换机名称'
              },
              type: {
                type: 'string',
                description: '交换机类型 (direct, topic, headers, fanout)',
                default: 'direct',
                enum: ['direct', 'topic', 'headers', 'fanout']
              },
              durable: {
                type: 'boolean',
                description: '是否持久化',
                default: true
              }
            },
            required: ['name']
          },
        },
        {
          name: 'get_exchange',
          description: '获取交换机信息',
          inputSchema: {
            type: 'object',
            properties: {
              vhost: {
                type: 'string',
                description: '虚拟主机名称 (默认: /)',
                default: '/'
              },
              name: {
                type: 'string',
                description: '交换机名称'
              }
            },
            required: ['name']
          },
        },
        {
          name: 'delete_exchange',
          description: '删除交换机',
          inputSchema: {
            type: 'object',
            properties: {
              vhost: {
                type: 'string',
                description: '虚拟主机名称 (默认: /)',
                default: '/'
              },
              name: {
                type: 'string',
                description: '交换机名称'
              }
            },
            required: ['name']
          },
        },
        {
          name: 'list_bindings',
          description: '列出指定虚拟主机下的所有绑定',
          inputSchema: {
            type: 'object',
            properties: {
              vhost: {
                type: 'string',
                description: '虚拟主机名称 (默认: /)',
                default: '/'
              }
            }
          },
        },
        {
          name: 'create_binding',
          description: '创建交换机到队列的绑定',
          inputSchema: {
            type: 'object',
            properties: {
              vhost: {
                type: 'string',
                description: '虚拟主机名称 (默认: /)',
                default: '/'
              },
              source: {
                type: 'string',
                description: '源交换机名称'
              },
              destination: {
                type: 'string',
                description: '目标队列名称'
              },
              routing_key: {
                type: 'string',
                description: '路由键 (默认: "")',
                default: ''
              },
              destination_type: {
                type: 'string',
                description: '目标类型 (queue或exchange，默认: queue)',
                default: 'queue',
                enum: ['queue', 'exchange']
              }
            },
            required: ['source', 'destination']
          },
        },
        {
          name: 'delete_binding',
          description: '删除交换机到队列的绑定',
          inputSchema: {
            type: 'object',
            properties: {
              vhost: {
                type: 'string',
                description: '虚拟主机名称 (默认: /)',
                default: '/'
              },
              source: {
                type: 'string',
                description: '源交换机名称'
              },
              destination: {
                type: 'string',
                description: '目标队列名称'
              },
              routing_key: {
                type: 'string',
                description: '路由键 (默认: "")',
                default: ''
              },
              destination_type: {
                type: 'string',
                description: '目标类型 (queue或exchange，默认: queue)',
                default: 'queue',
                enum: ['queue', 'exchange']
              }
            },
            required: ['source', 'destination']
          },
        },

        // ========== 虚拟主机管理 ==========
        {
          name: 'list_vhosts',
          description: '列出所有虚拟主机',
          inputSchema: {
            type: 'object',
            properties: {},
            required: []
          },
        },
        {
          name: 'create_vhost',
          description: '创建虚拟主机',
          inputSchema: {
            type: 'object',
            properties: {
              name: {
                type: 'string',
                description: '虚拟主机名称'
              },
              description: {
                type: 'string',
                description: '描述',
                default: ''
              }
            },
            required: ['name']
          },
        },
        {
          name: 'delete_vhost',
          description: '删除虚拟主机',
          inputSchema: {
            type: 'object',
            properties: {
              name: {
                type: 'string',
                description: '虚拟主机名称'
              }
            },
            required: ['name']
          },
        },

        // ========== 用户管理 ==========
        {
          name: 'list_users',
          description: '列出所有用户',
          inputSchema: {
            type: 'object',
            properties: {},
            required: []
          },
        },
        {
          name: 'create_user',
          description: '创建用户',
          inputSchema: {
            type: 'object',
            properties: {
              name: {
                type: 'string',
                description: '用户名'
              },
              password: {
                type: 'string',
                description: '密码'
              },
              tags: {
                type: 'string',
                description: '用户标签 (如: administrator, management)',
                default: 'management'
              }
            },
            required: ['name', 'password']
          },
        },
        {
          name: 'delete_user',
          description: '删除用户',
          inputSchema: {
            type: 'object',
            properties: {
              name: {
                type: 'string',
                description: '用户名'
              }
            },
            required: ['name']
          },
        },

        // ========== 连接管理 ==========
        {
          name: 'list_connections',
          description: '列出所有连接',
          inputSchema: {
            type: 'object',
            properties: {},
            required: []
          },
        },

        // ========== 消息发布接收 ==========
        {
          name: 'publish_message',
          description: '向交换机发布消息',
          inputSchema: {
            type: 'object',
            properties: {
              vhost: {
                type: 'string',
                description: '虚拟主机名称 (默认: /)',
                default: '/'
              },
              exchange: {
                type: 'string',
                description: '交换机名称 (留空使用默认交换机)',
                default: ''
              },
              routing_key: {
                type: 'string',
                description: '路由键'
              },
              message: {
                type: 'string',
                description: '消息内容'
              },
              content_type: {
                type: 'string',
                description: '内容类型 (默认: application/json)',
                default: 'application/json'
              }
            },
            required: ['routing_key', 'message']
          },
        },
        {
          name: 'consume_message',
          description: '从队列消费一条消息 (消息将被删除)',
          inputSchema: {
            type: 'object',
            properties: {
              vhost: {
                type: 'string',
                description: '虚拟主机名称 (默认: /)',
                default: '/'
              },
              queue: {
                type: 'string',
                description: '队列名称'
              },
              ackmode: {
                type: 'string',
                description: '确认模式 (ack_requeue_true, ack_requeue_false, reject_requeue_true, reject_requeue_false)',
                default: 'ack_requeue_true',
                enum: ['ack_requeue_true', 'ack_requeue_false', 'reject_requeue_true', 'reject_requeue_false']
              },
              encoding: {
                type: 'string',
                description: '编码方式 (auto, base64)',
                default: 'auto',
                enum: ['auto', 'base64']
              },
              count: {
                type: 'number',
                description: '获取消息的数量 (默认: 1，最大: 1)',
                default: 1,
                maximum: 1
              }
            },
            required: ['queue']
          },
        },
      ],
    }));

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        switch (name) {
          // ========== 集群管理 ==========
          case 'get_cluster_status':
            return await this.getClusterStatus();

          // ========== 队列管理 ==========
          case 'list_queues':
            return await this.listQueues(args);

          case 'create_queue':
            return await this.createQueue(args);

          case 'delete_queue':
            return await this.deleteQueue(args);

          // ========== 交换机管理 ==========
          case 'list_exchanges':
            return await this.listExchanges(args);

          case 'create_exchange':
            return await this.createExchange(args);

          case 'get_exchange':
            return await this.getExchange(args);

          case 'delete_exchange':
            return await this.deleteExchange(args);

          case 'list_bindings':
            return await this.listBindings(args);

          case 'create_binding':
            return await this.createBinding(args);

          case 'delete_binding':
            return await this.deleteBinding(args);

          // ========== 虚拟主机管理 ==========
          case 'list_vhosts':
            return await this.listVhosts();

          case 'create_vhost':
            return await this.createVhost(args);

          case 'delete_vhost':
            return await this.deleteVhost(args);

          // ========== 用户管理 ==========
          case 'list_users':
            return await this.listUsers();

          case 'create_user':
            return await this.createUser(args);

          case 'delete_user':
            return await this.deleteUser(args);

          // ========== 连接管理 ==========
          case 'list_connections':
            return await this.listConnections();

          // ========== 消息发布接收 ==========
          case 'publish_message':
            return await this.publishMessage(args);

          case 'consume_message':
            return await this.consumeMessage(args);

          default:
            throw new McpError(
              ErrorCode.MethodNotFound,
              `Unknown tool: ${name}`
            );
        }
      } catch (error) {
        if (axios.isAxiosError(error)) {
          return {
            content: [
              {
                type: 'text',
                text: `${name} 失败: ${error.response?.status} ${error.response?.statusText} - ${JSON.stringify(error.response?.data, null, 2)}`,
              },
            ],
            isError: true,
          };
        }
        throw error;
      }
    });
  }

  // ========== 集群管理 ==========
  private async getClusterStatus() {
    const response = await this.axiosInstance.get('/overview');
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(response.data, null, 2),
        },
      ],
    };
  }

  // ========== 队列管理 ==========
  private async listQueues(args: any = {}) {
    const vhost = encodeURIComponent(args.vhost || '/');
    const response = await this.axiosInstance.get(`/queues/${vhost}`);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(response.data, null, 2),
        },
      ],
    };
  }

  private async createQueue(args: any) {
    const vhost = encodeURIComponent(args.vhost || '/');
    const name = encodeURIComponent(args.name);

    await this.axiosInstance.put(`/queues/${vhost}/${name}`, {
      durable: args.durable !== false,
    });

    return {
      content: [
        {
          type: 'text',
          text: `队列 "${args.name}" 创建成功 (虚拟主机: ${args.vhost || '/'})`,
        },
      ],
    };
  }

  private async deleteQueue(args: any) {
    const vhost = encodeURIComponent(args.vhost || '/');
    const name = encodeURIComponent(args.name);

    await this.axiosInstance.delete(`/queues/${vhost}/${name}`);

    return {
      content: [
        {
          type: 'text',
          text: `队列 "${args.name}" 删除成功 (虚拟主机: ${args.vhost || '/'})`,
        },
      ],
    };
  }

  // ========== 交换机管理 ==========
  private async listExchanges(args: any = {}) {
    const vhost = encodeURIComponent(args.vhost || '/');
    const response = await this.axiosInstance.get(`/exchanges/${vhost}`);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(response.data, null, 2),
        },
      ],
    };
  }

  private async createExchange(args: any) {
    const { vhost = '/', name, type = 'direct', durable = true } = args;

    const vhostEncoded = encodeURIComponent(vhost);
    const nameEncoded = encodeURIComponent(name);

    await this.axiosInstance.put(`/exchanges/${vhostEncoded}/${nameEncoded}`, {
      type: type,
      durable: durable,
    });

    return {
      content: [
        {
          type: 'text',
          text: `交换机 "${name}" 创建成功 (类型: ${type}, 持久化: ${durable}, 虚拟主机: ${vhost})`,
        },
      ],
    };
  }

  private async getExchange(args: any) {
    const { vhost = '/', name } = args;

    const vhostEncoded = encodeURIComponent(vhost);
    const nameEncoded = encodeURIComponent(name);

    const response = await this.axiosInstance.get(`/exchanges/${vhostEncoded}/${nameEncoded}`);

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(response.data, null, 2),
        },
      ],
    };
  }

  private async deleteExchange(args: any) {
    const { vhost = '/', name } = args;

    const vhostEncoded = encodeURIComponent(vhost);
    const nameEncoded = encodeURIComponent(name);

    await this.axiosInstance.delete(`/exchanges/${vhostEncoded}/${nameEncoded}`);

    return {
      content: [
        {
          type: 'text',
          text: `交换机 "${name}" 删除成功 (虚拟主机: ${vhost})`,
        },
      ],
    };
  }

  private async listBindings(args: any = {}) {
    const vhost = encodeURIComponent(args.vhost || '/');
    const response = await this.axiosInstance.get(`/bindings/${vhost}`);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(response.data, null, 2),
        },
      ],
    };
  }

  private async createBinding(args: any) {
    const { vhost = '/', source, destination, routing_key = '', destination_type = 'queue' } = args;

    const vhostEncoded = encodeURIComponent(vhost);
    const sourceEncoded = encodeURIComponent(source);
    const destinationEncoded = encodeURIComponent(destination);

    await this.axiosInstance.post(`/bindings/${vhostEncoded}/e/${sourceEncoded}/${destination_type}/${destinationEncoded}`, {
      routing_key: routing_key,
    });

    return {
      content: [
        {
          type: 'text',
          text: `绑定创建成功 (交换机: "${source}" -> ${destination_type}: "${destination}", 路由键: "${routing_key}", 虚拟主机: ${vhost})`,
        },
      ],
    };
  }

  private async deleteBinding(args: any) {
    const { vhost = '/', source, destination, routing_key = '', destination_type = 'queue' } = args;

    const vhostEncoded = encodeURIComponent(vhost);
    const sourceEncoded = encodeURIComponent(source);
    const destinationEncoded = encodeURIComponent(destination);
    const routingKeyEncoded = encodeURIComponent(routing_key);

    await this.axiosInstance.delete(`/bindings/${vhostEncoded}/e/${sourceEncoded}/${destination_type}/${destinationEncoded}/${routingKeyEncoded}`);

    return {
      content: [
        {
          type: 'text',
          text: `绑定删除成功 (交换机: "${source}" -> ${destination_type}: "${destination}", 路由键: "${routing_key}", 虚拟主机: ${vhost})`,
        },
      ],
    };
  }

  // ========== 虚拟主机管理 ==========
  private async listVhosts() {
    const response = await this.axiosInstance.get('/vhosts');
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(response.data, null, 2),
        },
      ],
    };
  }

  private async createVhost(args: any) {
    const { name, description = '' } = args;

    await this.axiosInstance.put(`/vhosts/${encodeURIComponent(name)}`, {
      description: description,
    });

    return {
      content: [
        {
          type: 'text',
          text: `虚拟主机 "${name}" 创建成功`,
        },
      ],
    };
  }

  private async deleteVhost(args: any) {
    const { name } = args;

    await this.axiosInstance.delete(`/vhosts/${encodeURIComponent(name)}`);

    return {
      content: [
        {
          type: 'text',
          text: `虚拟主机 "${name}" 删除成功`,
        },
      ],
    };
  }

  // ========== 用户管理 ==========
  private async listUsers() {
    const response = await this.axiosInstance.get('/users');
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(response.data, null, 2),
        },
      ],
    };
  }

  private async createUser(args: any) {
    const { name, password, tags = 'management' } = args;

    await this.axiosInstance.put(`/users/${encodeURIComponent(name)}`, {
      password: password,
      tags: tags,
    });

    return {
      content: [
        {
          type: 'text',
          text: `用户 "${name}" 创建成功，标签: ${tags}`,
        },
      ],
    };
  }

  private async deleteUser(args: any) {
    const { name } = args;

    await this.axiosInstance.delete(`/users/${encodeURIComponent(name)}`);

    return {
      content: [
        {
          type: 'text',
          text: `用户 "${name}" 删除成功`,
        },
      ],
    };
  }

  // ========== 连接管理 ==========
  private async listConnections() {
    const response = await this.axiosInstance.get('/connections');
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(response.data, null, 2),
        },
      ],
    };
  }

  // ========== 消息发布接收 ==========
  private async publishMessage(args: any) {
    const { vhost = '/', exchange = '', routing_key, message, content_type = 'application/json' } = args;

    const vhostEncoded = encodeURIComponent(vhost);
    const exchangeEncoded = encodeURIComponent(exchange);

    await this.axiosInstance.post(`/exchanges/${vhostEncoded}/${exchangeEncoded}/publish`, {
      properties: {
        content_type: content_type,
      },
      routing_key: routing_key,
      payload: message,
      payload_encoding: 'string',
    });

    return {
      content: [
        {
          type: 'text',
          text: `消息发布成功 (交换机: "${exchange}", 路由键: "${routing_key}", 虚拟主机: ${vhost})`,
        },
      ],
    };
  }

  private async consumeMessage(args: any) {
    const { vhost = '/', queue, ackmode = 'ack_requeue_true', encoding = 'auto', count = 1 } = args;

    const vhostEncoded = encodeURIComponent(vhost);
    const queueEncoded = encodeURIComponent(queue);

    const params = new URLSearchParams({
      ackmode,
      encoding,
      count: count.toString(),
    });

    const response = await this.axiosInstance.post(`/queues/${vhostEncoded}/${queueEncoded}/get`, null, {
      params: params,
    });

    if (response.data.length === 0) {
      return {
        content: [
          {
            type: 'text',
            text: `队列 "${queue}" 为空，没有消息可消费 (虚拟主机: ${vhost})`,
          },
        ],
      };
    }

    const message = response.data[0];

    return {
      content: [
        {
          type: 'text',
          text: `消息接收成功 (队列: "${queue}", 虚拟主机: ${vhost})\n${JSON.stringify(message, null, 2)}`,
        },
      ],
    };
  }

  async run() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('RabbitMQ Maintenance MCP server running on stdio');
  }
}

const server = new RabbitMQMaintenanceServer();
server.run().catch(console.error);
