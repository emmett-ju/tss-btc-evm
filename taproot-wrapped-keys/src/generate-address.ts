import * as bitcoin from "bitcoinjs-lib";
import * as ecc from "@bitcoin-js/tiny-secp256k1-asmjs";
import { ECPairFactory } from "ecpair";

bitcoin.initEccLib(ecc);
const ECPair = ECPairFactory(ecc);

/**
 * Generate Bitcoin P2PKH address from public key
 */
export function generateBtcAddressP2PKH(
    publicKey: string,
    network: "mainnet" | "testnet" = "testnet"
): string {
    // Remove 0x prefix if present
    if (publicKey.startsWith("0x") || publicKey.startsWith("0X")) {
        publicKey = publicKey.slice(2);
    }
    
    const pubKeyBuffer = Buffer.from(publicKey, "hex");
    
    const bitcoinNetwork = network === "mainnet" 
        ? bitcoin.networks.bitcoin 
        : bitcoin.networks.testnet;
    
    const { address } = bitcoin.payments.p2pkh({
        pubkey: pubKeyBuffer,
        network: bitcoinNetwork,
    });
    
    if (!address) {
        throw new Error("Failed to generate Bitcoin P2PKH address");
    }
    
    return address;
}

/**
 * Generate Bitcoin Taproot (P2TR) address from public key
 */
export function generateBtcAddressP2TR(
    publicKey: string,
    network: "mainnet" | "testnet" = "testnet"
): string {
    // Remove 0x prefix if present
    if (publicKey.startsWith("0x") || publicKey.startsWith("0X")) {
        publicKey = publicKey.slice(2);
    }
    
    const keyPair = ECPair.fromPublicKey(Buffer.from(publicKey, "hex"));
    const pubKey = keyPair.publicKey;
    const xOnlyPubKey = pubKey.slice(1); // Remove prefix byte
    
    const bitcoinNetwork = network === "mainnet" 
        ? bitcoin.networks.bitcoin 
        : bitcoin.networks.testnet;
    
    const { address } = bitcoin.payments.p2tr({
        pubkey: Buffer.from(xOnlyPubKey),
        network: bitcoinNetwork,
    });
    
    if (!address) {
        throw new Error("Failed to generate Bitcoin Taproot address");
    }
    
    return address;
}

// CLI usage - run directly with tsx or npm run address
const args = process.argv.slice(2);

if (args.length === 0) {
    console.log(`
用法: npm run address <公钥> [类型] [网络]
   或: tsx src/generate-address.ts <公钥> [类型] [网络]

参数:
  公钥      - 十六进制格式的公钥（带或不带 0x 前缀）
  类型      - 地址类型: p2pkh (默认) 或 p2tr (Taproot)
  网络      - 网络: testnet (默认) 或 mainnet

示例:
  npm run address 0x1234...abcd
  npm run address 0x1234...abcd p2pkh testnet
  npm run address 0x1234...abcd p2tr testnet
  npm run address 0x1234...abcd p2tr mainnet
        `);
    process.exit(1);
}

const publicKey = args[0];
const addressType = args[1] || "p2pkh";
const network = (args[2] || "testnet") as "mainnet" | "testnet";

try {
    let address: string;
    if (addressType === "p2tr") {
        address = generateBtcAddressP2TR(publicKey, network);
        console.log(`\n✅ Taproot (P2TR) 地址 (${network}):`);
    } else {
        address = generateBtcAddressP2PKH(publicKey, network);
        console.log(`\n✅ P2PKH 地址 (${network}):`);
    }
    console.log(`   ${address}\n`);
} catch (error: any) {
    console.error(`\n❌ 错误: ${error.message}\n`);
    process.exit(1);
}

