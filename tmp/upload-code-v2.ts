import { S3Storage } from "coze-coding-dev-sdk";
import { readFileSync } from "fs";

async function uploadCodePackage() {
  console.log("上传完整代码包到对象存储...");

  const storage = new S3Storage({
    endpointUrl: process.env.COZE_BUCKET_ENDPOINT_URL,
    accessKey: "",
    secretKey: "",
    bucketName: process.env.COZE_BUCKET_NAME,
    region: "cn-beijing",
  });

  const fileContent = readFileSync("/tmp/kindergarten-evidence-code.tar.gz");

  console.log("上传文件...");
  const fileKey = await storage.uploadFile({
    fileContent: fileContent,
    fileName: "kindergarten-evidence-code-v2.tar.gz",
    contentType: "application/gzip",
  });

  console.log("文件已上传，Key:", fileKey);

  console.log("生成下载链接...");
  const downloadUrl = await storage.generatePresignedUrl({
    key: fileKey,
    expireTime: 86400 * 30, // 30天有效期
  });

  console.log("\n✅ 上传成功！");
  console.log("\n📦 下载链接：");
  console.log(downloadUrl);
  console.log("\n📝 包含内容：");
  console.log("- 完整源代码");
  console.log("- 部署指南 (DEPLOYMENT_GUIDE.md)");
  console.log("- 快速开始 (QUICK_START.md)");
  console.log("- 数据库初始化脚本");
  console.log("- 知识库数据 (905条)");
  console.log("\n文件大小：946KB");
  console.log("有效期：30天");
}

uploadCodePackage().catch(console.error);
