import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.IvParameterSpec;
import java.security.*;
import java.util.*;
import java.nio.charset.StandardCharsets;
import java.util.Base64;

class HybridSecurePaymentSystem {

    // Blockchain Structure
    static class Block {
        int index;
        long timestamp;
        String data;
        String previousHash;
        String hash;
        int nonce;

        public Block(int index, String data, String previousHash) {
            this.index = index;
            this.timestamp = System.currentTimeMillis();
            this.data = data;
            this.previousHash = previousHash;
            this.hash = mineBlock();
        }

        public String calculateHash() {
            try {
                String input = index + data + timestamp + previousHash + nonce;
                MessageDigest digest = MessageDigest.getInstance("SHA-256");
                byte[] hashBytes = digest.digest(input.getBytes(StandardCharsets.UTF_8));

                StringBuilder sb = new StringBuilder();
                for (byte b : hashBytes) {
                    sb.append(String.format("%02x", b));
                }
                return sb.toString();
            } catch (Exception e) {
                throw new RuntimeException(e);
            }
        }

        public String mineBlock() {
            String target = "0";

            while (true) {
                String newHash = calculateHash();
                if (newHash.startsWith(target)) {
                    return newHash;
                }
                nonce++;
            }
        }
    }

    // Blockchain List
    static ArrayList<Block> blockchain = new ArrayList<>();

    // AES Encryption
    public static String encryptAES(String data, SecretKey key, byte[] iv) throws Exception {
        Cipher cipher = Cipher.getInstance("AES/CBC/PKCS5Padding");
        cipher.init(Cipher.ENCRYPT_MODE, key, new IvParameterSpec(iv));
        byte[] encrypted = cipher.doFinal(data.getBytes(StandardCharsets.UTF_8));
        return Base64.getEncoder().encodeToString(encrypted);
    }

    // AES Decryption
    public static String decryptAES(String encryptedData, SecretKey key, byte[] iv) throws Exception {
        Cipher cipher = Cipher.getInstance("AES/CBC/PKCS5Padding");
        cipher.init(Cipher.DECRYPT_MODE, key, new IvParameterSpec(iv));
        byte[] decrypted = cipher.doFinal(Base64.getDecoder().decode(encryptedData));
        return new String(decrypted, StandardCharsets.UTF_8);
    }

    // RSA Signature
    public static byte[] signData(String data, PrivateKey privateKey) throws Exception {
        Signature signature = Signature.getInstance("SHA256withRSA");
        signature.initSign(privateKey);
        signature.update(data.getBytes(StandardCharsets.UTF_8));
        return signature.sign();
    }

    // RSA Verification
    public static boolean verifySignature(String data, byte[] sign, PublicKey publicKey) throws Exception {
        Signature signature = Signature.getInstance("SHA256withRSA");
        signature.initVerify(publicKey);
        signature.update(data.getBytes(StandardCharsets.UTF_8));
        return signature.verify(sign);
    }

    // Fraud Detection
    public static boolean detectFraud(double amount) {
        return amount > 5000;
    }

    // Replay Protection
    static HashSet<String> usedNonces = new HashSet<>();

    public static boolean checkReplayAttack(String nonce) {
        if (usedNonces.contains(nonce)) {
            return true;
        }
        usedNonces.add(nonce);
        return false;
    }

    public static void main(String[] args) {

        try {
            Scanner sc = new Scanner(System.in);

            System.out.println("========================================");
            System.out.println(" Secure Inter-Branch Payment System ");
            System.out.println("========================================\n");

            // User Input
            System.out.print("Enter Sender Name: ");
            String sender = sc.nextLine();

            System.out.print("Enter Receiver Name: ");
            String receiver = sc.nextLine();

            System.out.print("Enter Amount: ");
            double amount = sc.nextDouble();
            sc.nextLine();

            // Nonce Generation
            String nonce = UUID.randomUUID().toString();

            // Replay Attack Check
            if (checkReplayAttack(nonce)) {
                System.out.println("Replay Attack Detected! Transaction Blocked.");
                return;
            }

            // Fraud Detection
            if (detectFraud(amount)) {
                System.out.println("Warning: High-value transaction flagged!");
            }

            // Transaction Data
            String transaction = sender + " -> " + receiver + " : ₹" + amount;

            // AES Key Generation
            KeyGenerator keyGen = KeyGenerator.getInstance("AES");
            keyGen.init(256);
            SecretKey aesKey = keyGen.generateKey();

            // IV Generation
            byte[] iv = new byte[16];
            SecureRandom random = new SecureRandom();
            random.nextBytes(iv);

            // Encrypt Transaction
            String encryptedData = encryptAES(transaction, aesKey, iv);

            // RSA Key Pair
            KeyPairGenerator keyPairGenerator = KeyPairGenerator.getInstance("RSA");
            keyPairGenerator.initialize(2048);
            KeyPair keyPair = keyPairGenerator.generateKeyPair();

            // Digital Signature
            byte[] signature = signData(transaction, keyPair.getPrivate());

            // Blockchain Entry
            String previousHash = blockchain.size() == 0 ? "0" : blockchain.get(blockchain.size() - 1).hash;
            Block newBlock = new Block(blockchain.size(), transaction, previousHash);
            blockchain.add(newBlock);

            // Output
            System.out.println("\n=========== TRANSACTION DETAILS ===========");
            System.out.println("Original Transaction : " + transaction);
            System.out.println("Encrypted Data       : " + encryptedData);
            System.out.println("Nonce                : " + nonce);
            System.out.println("Block Hash           : " + newBlock.hash);
            System.out.println("Previous Hash        : " + newBlock.previousHash);
            System.out.println("===========================================");

            // Signature Verification
            boolean valid = verifySignature(transaction, signature, keyPair.getPublic());

            if (valid) {
                System.out.println("Digital Signature Verified Successfully!");
            } else {
                System.out.println("Signature Verification Failed!");
            }

            // Decryption
            String decrypted = decryptAES(encryptedData, aesKey, iv);

            System.out.println("\n=========== DECRYPTED DATA ===========");
            System.out.println(decrypted);
            System.out.println("======================================");

            // Blockchain Validation
            boolean blockchainValid = true;

            for (int i = 1; i < blockchain.size(); i++) {
                Block current = blockchain.get(i);
                Block previous = blockchain.get(i - 1);

                if (!current.hash.equals(current.calculateHash())) {
                    blockchainValid = false;
                    break;
                }

                if (!current.previousHash.equals(previous.hash)) {
                    blockchainValid = false;
                    break;
                }
            }

            if (blockchainValid) {
                System.out.println("\nBlockchain Validation Successful!");
            } else {
                System.out.println("\nBlockchain Tampering Detected!");
            }

            System.out.println("\nTransaction Completed Securely.");

        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}