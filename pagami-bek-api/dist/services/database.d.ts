import { PoolClient, QueryResult, QueryResultRow } from 'pg';
export declare function query<T extends QueryResultRow = any>(text: string, params?: any[]): Promise<QueryResult<T>>;
export declare function getClient(): Promise<PoolClient>;
export declare function transaction<T>(callback: (client: PoolClient) => Promise<T>): Promise<T>;
export declare function checkHealth(): Promise<boolean>;
export declare function closePool(): Promise<void>;
declare const _default: {
    query: typeof query;
    getClient: typeof getClient;
    transaction: typeof transaction;
    checkHealth: typeof checkHealth;
    closePool: typeof closePool;
};
export default _default;
//# sourceMappingURL=database.d.ts.map