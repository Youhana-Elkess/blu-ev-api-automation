import {
  HubConnectionBuilder,
  LogLevel,
  HttpClient,
  DefaultHttpClient,
  HttpRequest,
  HttpResponse,
  HttpTransportType,
  NullLogger,
} from '@microsoft/signalr';
import { SwapResult } from '../models/swap.model';

class AuthHttpClient extends HttpClient {
  private inner: DefaultHttpClient;

  constructor(private accessToken: string, logger: import('@microsoft/signalr').ILogger) {
    super();
    this.inner = new DefaultHttpClient(logger);
  }

  send(request: HttpRequest): Promise<HttpResponse> {
    request.headers = {
      ...request.headers,
      'Authorization': `Bearer ${this.accessToken}`,
    };
    return this.inner.send(request);
  }
}

export class WsClient {
  private connection: import('@microsoft/signalr').HubConnection | null = null;
  private resolveResult: ((value: SwapResult) => void) | null = null;
  private resolveDisconnect: ((value: string) => void) | null = null;

  async connect(hubUrl: string, accessToken: string): Promise<void> {
    const httpClient = new AuthHttpClient(accessToken, NullLogger.instance);
    this.connection = new HubConnectionBuilder()
      .withUrl(hubUrl, {
        httpClient,
        transport: HttpTransportType.LongPolling,
      })
      .configureLogging(LogLevel.Warning)
      .build();

    this.connection.on('Result', (data: SwapResult) => {
      if (this.resolveResult) {
        this.resolveResult(data);
        this.resolveResult = null;
      }
    });

    this.connection.on('ForceDisconnect', (message: string) => {
      if (this.resolveDisconnect) {
        this.resolveDisconnect(message);
        this.resolveDisconnect = null;
      }
    });

    await this.connection.start();
  }

  async registerConnection(userId: string, language = 'en'): Promise<void> {
    await this.connection!.invoke('RegisterConnection', userId, language);
  }

  waitForSwapResult(timeoutMs = 30000): Promise<SwapResult> {
    return new Promise<SwapResult>((resolve, reject) => {
      this.resolveResult = resolve;
      setTimeout(() => {
        this.resolveResult = null;
        reject(new Error(`Timed out waiting for swap result after ${timeoutMs}ms`));
      }, timeoutMs);
    });
  }

  waitForForceDisconnect(timeoutMs = 30000): Promise<string> {
    return new Promise<string>((resolve, reject) => {
      this.resolveDisconnect = resolve;
      setTimeout(() => {
        this.resolveDisconnect = null;
        reject(new Error(`Timed out waiting for ForceDisconnect after ${timeoutMs}ms`));
      }, timeoutMs);
    });
  }

  async disconnect(): Promise<void> {
    if (this.connection) {
      await this.connection.stop();
      this.connection = null;
    }
    this.resolveResult = null;
    this.resolveDisconnect = null;
  }
}
