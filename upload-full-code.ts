import { S3Storage } from "coze-coding-dev-sdk";
import { readFileSync } from "fs";

async function uploadFullCodePackage() {
  console.log("上传完整代码包（包含所有文件，不含node_modules）...");

  const storage = new S3Storage({
    endpointUrl: process.env.COZE_BUCKET_ENDPOINT_URL,
    accessKey: "",
    secretKey: "",
    bucketName: process.env.COZE_BUCKET_NAME,
    region: "cn-beijing",
  });

  const fileContent = readFileSync("/tmp/kindergarten-evidence-code-full.tar.gz");

  console.log("上传文件...");
  const fileKey = await storage.uploadFile({
    fileContent: fileContent,
    fileName: "kindergarten-evidence-code-full.tar.gz",
    contentType: "application/gzip",
  });

  console.log("文件已上传，Key:", fileKey);

  console.log("生成下载链接...");
  const downloadUrl = await storage.generatePresignedUrl({
    key: fileKey,
    expireTime: 86400 * 30, // 30天有效期
  });

  console.log("\n✅ 上传成功！");
  console.log("\n📦 完整代码包下载链接：");
  console.log(downloadUrl);
  console.log("\n📝 包含内容：");
  console.log("- 完整源代码");
  console.log("- 数据库初始化脚本");
  console.log("- 知识库数据（905条）");
  console.log("- 所有配置文件");
  console.log("- 部署文档");
  console.log("- Quick Start");
  console.log("\n📊 文件大小：284MB");
  console.log("⚠️  说明：包含所有文件，但不包含 node_modules（需自行安装）");
  console.log("⏰ 有效期：30天");
}

uploadFullCodePackage().catch(console.error);
