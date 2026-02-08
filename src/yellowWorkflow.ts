import { createAppSessionMessage, createCloseAppSessionMessage, parseAnyRPCResponse, RPCResponse } from '@erc7824/nitrolite';
import { type Address, type Hex } from 'viem';

export class YellowWorkflow {
    private ws: WebSocket | null = null;
    private messageSigner: ((payload: any) => Promise<string>) | null = null;
    private userAddress: Address | null = null;
    private sessionId: Hex | null = null;
    private partnerAddress: Address | null = null;
    private onSessionReady: (() => void) | null = null;

    constructor(userAddress: Address, messageSigner: (payload: any) => Promise<string>) {
        this.userAddress = userAddress;
        this.messageSigner = messageSigner;
    }

    async init() {
        return new Promise<void>((resolve, reject) => {
            const clearNodeUrl = 'wss://clearnet-sandbox.yellow.com/ws';
            this.ws = new WebSocket(clearNodeUrl);

            this.ws.onopen = () => {
                console.log('🟢 Connected to Yellow Network!');
                resolve();
            };

            this.ws.onerror = (error) => {
                console.error('🔴 Yellow WebSocket error:', error);
                reject(error);
            };

            this.ws.onmessage = (event) => {
                const response = parseAnyRPCResponse(event.data);
                this.handleMessage(response);
            };
        });
    }

    async createSession(partnerAddress: Address) {
        this.partnerAddress = partnerAddress;
        const appDefinition = {
            application: 'Payment App',
            protocol: 'NitroRPC/0.4' as any,
            participants: [this.userAddress!, partnerAddress],
            weights: [50, 50],
            quorum: 100,
            challenge: 0,
            nonce: Date.now()
        };

        const allocations = [
            { participant: this.userAddress!, asset: 'usdc', amount: '800000' },
            { participant: partnerAddress, asset: 'usdc', amount: '200000' }
        ];

        const sessionMessage = await createAppSessionMessage(
            this.messageSigner as any,
            { definition: appDefinition, allocations }
        );

        this.ws?.send(sessionMessage);
        console.log('✅ Payment session creation requested...');
    }

    async sendPointPayment() {
        if (!this.sessionId || !this.partnerAddress) {
            console.warn('⚠️ Cannot send payment: session not ready');
            return;
        }

        const amount = '1000'; // 0.001 USDC
        const paymentData = {
            type: 'payment',
            amount,
            recipient: this.partnerAddress,
            timestamp: Date.now()
        };

        const signature = await this.messageSigner!(paymentData);

        this.ws?.send(JSON.stringify({
            ...paymentData,
            signature,
            sender: this.userAddress,
            sessionId: this.sessionId
        }));

        console.log(`💸 Sent ${amount} (0.001 USDC) instantly!`);
    }

    async settle() {
        if (!this.sessionId) return;

        // Final allocations - simplified to sending 1000 per point
        // In a real state channel, we'd track the total balance
        const allocations = [
            { participant: this.userAddress!, asset: 'usdc', amount: '799000' },
            { participant: this.partnerAddress!, asset: 'usdc', amount: '201000' }
        ];

        const closeMessage = await createCloseAppSessionMessage(
            this.messageSigner as any,
            {
                app_session_id: this.sessionId,
                allocations
            }
        );

        this.ws?.send(closeMessage);
        console.log('🏁 Session settlement requested!');
    }

    private handleMessage(message: RPCResponse) {
        // Handle session_created or similar RPC response
        if ('result' in message && message.result && (message.result as any).sessionId) {
            this.sessionId = (message.result as any).sessionId;
            console.log('✅ Session ready:', this.sessionId);
            if (this.onSessionReady) this.onSessionReady();
        } else if ((message as any).type === 'payment') {
            console.log('💰 Payment received:', (message as any).amount);
        }
    }

    public onReady(callback: () => void) {
        this.onSessionReady = callback;
    }
}
