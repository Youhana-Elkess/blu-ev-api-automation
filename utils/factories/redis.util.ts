import Redis from 'ioredis';

export class RedisUtil {
    private redis: Redis;

    constructor() {
        this.redis = new Redis({
            host: process.env.REDIS_HOST || 'localhost',
            port: Number(process.env.REDIS_PORT) || 6379,
            password: process.env.REDIS_PASSWORD,
        });
    }

    async getOtp(identifier: string): Promise<string | null> {
        // Backend key pattern is OTP_{phoneNumber}
        const key = `OTP_${identifier}`; 
        const rawValue = await this.redis.get(key);
        
        // The backend serializes strings with quotes (JSON), so we strip them
        return rawValue ? rawValue.replace(/^"|"$/g, '') : null;
    }

    async disconnect() {
        await this.redis.quit();
    }
}
