import { S3Storage } from "coze-coding-dev-sdk";
import { readFileSync } from "fs";

async function uploadCodePackage() {
  console.log("初始化对象存储...");

  const storage = new S3Storage({
    endpointUrl: process.env.COZE_BUCKET_ENDPOINT_URL,
    accessKey: "",
    secretKey: "",
    bucketName: process.env.COZE_BUCKET_NAME,
    region: "cn-beijing",
  });

  console.log("读取代码压缩包...");

  const fileContent = readFileSync("/tmp/kindergarten-evidence-code.tar.gz");

  console.log("上传文件...");

  const fileKey = await storage.uploadFile({
    fileContent: fileContent,
    fileName: "kindergarten-evidence-code.tar.gz",
    contentType: "application/gzip",
  });

  console.log("文件已上传，Key:", fileKey);

  console.log("生成下载链接...");

  const downloadUrl = await storage.generatePresignedUrl({
    key: fileKey,
    expireTime: 86400 * 7, // 7天有效期
  });

  console.log("\n✅ 上传成功！");
  console.log("\n📦 下载链接：");
  console.log(downloadUrl);
  console.log("\n📝 文件信息：");
  console.log("- 文件名：kindergarten-evidence-code.tar.gz");
  console.log("- 大小：1.1MB");
  console.log("- 有效期：7天");
  console.log("\n使用说明：");
  console.log("1. 下载后解压：tar -xzf kindergarten-evidence-code.tar.gz");
  console.log("2. 进入目录：cd projects");
  console.log("3. 安装依赖：pnpm install");
  console.log("4. 配置环境变量：cp .env.example .env");
  console.log("5. 启动服务：pnpm dev");
}

uploadCodePackage().catch(console.error);
