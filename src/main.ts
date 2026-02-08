import { Game } from './Game';
import { YellowWorkflow } from './yellowWorkflow';

/**
 * Main entry point - Initializes canvas, handles overlay events, and manages game lifecycle
 */

let game: Game | null = null;
let yellowWorkflow: YellowWorkflow | null = null;
let resizeTimeout: number | null = null;

/**
 * Initialize the game canvas with full window dimensions
 */
function initializeCanvas(): HTMLCanvasElement {
    const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
    if (!canvas) {
        throw new Error('Canvas element not found');
    }

    // Set canvas to full window dimensions
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    return canvas;
}

/**
 * Handle window resize events with debouncing
 */
function setupResizeListener(canvas: HTMLCanvasElement): void {
    window.addEventListener('resize', () => {
        // Debounce resize events to avoid excessive updates
        if (resizeTimeout !== null) {
            clearTimeout(resizeTimeout);
        }

        resizeTimeout = window.setTimeout(() => {
            // Update canvas dimensions to match new window size
            const newWidth = window.innerWidth;
            const newHeight = window.innerHeight;

            canvas.width = newWidth;
            canvas.height = newHeight;

            // If game is running, update its dimensions
            if (game) {
                game.resize(newWidth, newHeight);
            }

            resizeTimeout = null;
        }, 100);
    });
}

async function setupWallet(): Promise<{ userAddress: string; messageSigner: (payload: any) => Promise<string> }> {
    const eth = (window as any).ethereum;
    if (!eth) {
        throw new Error('MetaMask not found');
    }

    const accounts = await eth.request({
        method: 'eth_requestAccounts'
    });

    const userAddress = accounts[0];
    const messageSigner = async (payload: any) => {
        const message = typeof payload === 'string' ? payload : JSON.stringify(payload);
        return await eth.request({
            method: 'personal_sign',
            params: [message, userAddress]
        });
    };

    return { userAddress, messageSigner };
}

/**
 * Handle start button click - hide overlay and start game
 */
function setupStartButton(canvas: HTMLCanvasElement): void {
    const startButton = document.getElementById('startButton');
    const startOverlay = document.getElementById('startOverlay');
    const playerNameInput = document.getElementById('playerName') as HTMLInputElement;
    const partnerAddressInput = document.getElementById('partnerAddress') as HTMLInputElement;

    if (!startButton || !startOverlay || !playerNameInput || !partnerAddressInput) {
        throw new Error('Required overlay elements not found');
    }

    startButton.addEventListener('click', async () => {
        const playerName = playerNameInput.value.trim();
        const partnerAddress = partnerAddressInput.value.trim();

        // Validate inputs
        if (playerName === '') {
            alert('Please enter your name to start the game!');
            return;
        }

        if (partnerAddress === '' || !partnerAddress.startsWith('0x')) {
            alert('Please enter a valid partner USDC address!');
            return;
        }

        try {
            startButton.innerText = 'Connecting Wallet...';
            startButton.setAttribute('disabled', 'true');

            // Setup Wallet
            const { userAddress, messageSigner } = await setupWallet();

            // Initialize Yellow Workflow
            yellowWorkflow = new YellowWorkflow(userAddress as any, messageSigner);
            await yellowWorkflow.init();

            // Create Session
            await yellowWorkflow.createSession(partnerAddress as any);

            // Hide start overlay
            startOverlay.style.display = 'none';

            // Clean up previous game if exists
            if (game) {
                game.destroy();
            }

            // Initialize and start new game
            game = new Game(canvas, playerName, yellowWorkflow, partnerAddress);

            startButton.innerText = 'Start Game';
            startButton.removeAttribute('disabled');

        } catch (error) {
            console.error('Failed to start game with Yellow integration:', error);
            alert('Failed to connect to wallet or Yellow Network. See console for details.');
            startButton.innerText = 'Start Game';
            startButton.removeAttribute('disabled');
        }
    });

    // Allow Enter key to start game
    playerNameInput.addEventListener('keydown', (event: KeyboardEvent) => {
        if (event.key === 'Enter') {
            startButton.click();
        }
    });
}

/**
 * Handle restart button click - reset and start new game
 */
function setupRestartButton(canvas: HTMLCanvasElement): void {
    const restartButton = document.getElementById('restartButton');
    const gameOverOverlay = document.getElementById('gameOverOverlay');
    const startOverlay = document.getElementById('startOverlay');
    const playerNameInput = document.getElementById('playerName') as HTMLInputElement;

    if (!restartButton || !gameOverOverlay || !startOverlay || !playerNameInput) {
        throw new Error('Required overlay elements not found');
    }

    restartButton.addEventListener('click', () => {
        // Hide game over overlay
        gameOverOverlay.style.display = 'none';

        // Clean up previous game
        if (game) {
            game.destroy();
            game = null;
        }

        // Show start overlay again
        startOverlay.style.display = 'flex';
        playerNameInput.focus();
    });
}

/**
 * Main initialization function
 */
function main(): void {
    try {
        // Initialize canvas
        const canvas = initializeCanvas();

        // Set up resize listener
        setupResizeListener(canvas);

        // Set up start button
        setupStartButton(canvas);

        // Set up restart button
        setupRestartButton(canvas);

        // Focus on player name input when page loads
        const playerNameInput = document.getElementById('playerName') as HTMLInputElement;
        if (playerNameInput) {
            playerNameInput.focus();
        }
    } catch (error) {
        console.error('Failed to initialize game:', error);
        alert('Failed to initialize game. Please refresh the page.');
    }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', main);
} else {
    main();
}
