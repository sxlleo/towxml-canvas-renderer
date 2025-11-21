# 发布检查清单

## 发布前检查

### 1. 代码检查
- [ ] 所有代码已提交到 Git
- [ ] 代码已通过 TypeScript 编译（无错误）
- [ ] 已运行测试（如果有）
- [ ] 代码已通过代码审查

### 2. 版本管理
- [ ] 更新 `package.json` 中的版本号
- [ ] 更新 `CHANGELOG.md`（如果有）
- [ ] 提交版本更新到 Git

### 3. 构建验证
```bash
# 清理旧的构建产物
pnpm run clean

# 构建项目
pnpm run build

# 验证构建产物
ls -la dist/
```

确保以下文件存在：
- `dist/index.js` - 主入口文件
- `dist/index.d.ts` - TypeScript 类型定义文件
- `dist/MarkdownRenderer.js` - 主渲染器类
- 其他必要的依赖文件

### 4. 发布到 npm

#### 4.1 登录 npm
```bash
npm login
```

#### 4.2 检查发布内容
```bash
# 查看将要发布的文件列表（pnpm pack 不支持 --dry-run，使用 npm 命令）
npm pack --dry-run

# 或者直接打包查看（会生成 .tgz 文件，检查后删除即可）
pnpm pack
# 检查生成的 towxml-canvas-renderer-*.tgz 文件内容
# 然后删除：rm towxml-canvas-renderer-*.tgz
```

#### 4.3 发布包
```bash
# 发布到 npm（会自动执行 prepublishOnly 脚本进行构建）
pnpm publish
```

#### 4.4 发布到私有源（如果需要）
```bash
# 发布到指定的 registry
pnpm publish --registry=https://your-registry.com
```

### 5. 发布后验证

#### 5.1 创建测试项目
```bash
mkdir test-package
cd test-package
pnpm init
pnpm add towxml-canvas-renderer
```

#### 5.2 在微信小程序中测试
1. 创建新的微信小程序项目
2. 安装包：`pnpm add towxml-canvas-renderer` 或 `npm install towxml-canvas-renderer`
3. 在微信开发者工具中构建 npm
4. 测试导入和使用

### 6. Git 标签（可选但推荐）
```bash
# 创建版本标签
git tag v1.0.0
git push origin v1.0.0
```

## 版本号规范

遵循 [语义化版本](https://semver.org/lang/zh-CN/)：

- **主版本号（MAJOR）**：不兼容的 API 修改
- **次版本号（MINOR）**：向下兼容的功能性新增
- **修订号（PATCH）**：向下兼容的问题修正

使用 pnpm version 命令更新版本：
```bash
pnpm version patch   # 1.0.0 -> 1.0.1
pnpm version minor   # 1.0.0 -> 1.1.0
pnpm version major   # 1.0.0 -> 2.0.0
```

## 常见问题

### 问题1：发布失败 - 包名已存在
**解决方案**：修改 `package.json` 中的 `name` 字段，使用唯一的包名

### 问题2：发布失败 - 权限不足
**解决方案**：确保已登录正确的 npm 账号，并且有该包的发布权限

### 问题3：构建失败 - TypeScript 错误
**解决方案**：修复所有 TypeScript 编译错误后再发布

### 问题4：小程序中无法使用
**解决方案**：
1. 确保已在小程序中构建 npm
2. 检查 `package.json` 中的 `miniprogram` 字段是否正确
3. 检查导入路径是否正确

