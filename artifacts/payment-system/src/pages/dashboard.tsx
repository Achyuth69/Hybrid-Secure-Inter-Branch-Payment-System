import { useEffect } from "react";
import { MainLayout } from "@/components/layout/main-layout";
import { 
  useGetMe, 
  useGetTransactionSummary, 
  useValidateBlockchain,
  getGetMeQueryKey,
  getGetTransactionSummaryQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowUpRight, ArrowDownLeft, ShieldAlert, Activity, CheckCircle2, AlertTriangle, Link as LinkIcon, DollarSign, ListOrdered } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";

export default function Dashboard() {
  const { data: user, isLoading: isUserLoading } = useGetMe({ query: { queryKey: getGetMeQueryKey() } });
  const { data: summary, isLoading: isSummaryLoading } = useGetTransactionSummary({ query: { queryKey: getGetTransactionSummaryQueryKey() } });
  const { data: validation, isLoading: isValidationLoading } = useValidateBlockchain();

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-border pb-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Command Center</h1>
            {isUserLoading ? (
              <Skeleton className="h-5 w-48 mt-2" />
            ) : (
              <p className="text-muted-foreground font-mono text-sm mt-1">
                Officer: <span className="text-foreground font-semibold">{user?.username}</span> | 
                Branch: <span className="text-foreground font-semibold">{user?.branch || "UNASSIGNED"}</span>
              </p>
            )}
          </div>
          
          <div className="flex items-center gap-3">
            {isValidationLoading ? (
              <Skeleton className="h-9 w-32" />
            ) : (
              <Link href="/blockchain">
                <div className={`flex items-center gap-2 px-3 py-1.5 rounded-md border font-mono text-xs font-semibold cursor-pointer transition-colors ${
                  validation?.isValid 
                    ? "bg-green-500/10 text-green-500 border-green-500/20 hover:bg-green-500/20" 
                    : "bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/20"
                }`} data-testid="status-blockchain">
                  {validation?.isValid ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                  CHAIN: {validation?.isValid ? "SECURE" : "COMPROMISED"}
                </div>
              </Link>
            )}
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Available Funds</CardTitle>
              <DollarSign className="w-4 h-4 text-primary" />
            </CardHeader>
            <CardContent>
              {isUserLoading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <div className="text-2xl font-bold font-mono" data-testid="stat-balance">
                  ${user?.balance?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              )}
            </CardContent>
          </Card>
          
          <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Total Sent</CardTitle>
              <ArrowUpRight className="w-4 h-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              {isSummaryLoading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <div className="text-2xl font-bold font-mono text-blue-500" data-testid="stat-sent">
                  ${summary?.totalSent?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              )}
            </CardContent>
          </Card>
          
          <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Total Received</CardTitle>
              <ArrowDownLeft className="w-4 h-4 text-green-500" />
            </CardHeader>
            <CardContent>
              {isSummaryLoading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <div className="text-2xl font-bold font-mono text-green-500" data-testid="stat-received">
                  ${summary?.totalReceived?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              )}
            </CardContent>
          </Card>
          
          <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Security Flags</CardTitle>
              <ShieldAlert className={`w-4 h-4 ${(summary?.flaggedCount || 0) > 0 ? "text-destructive" : "text-muted-foreground"}`} />
            </CardHeader>
            <CardContent>
              {isSummaryLoading ? (
                <Skeleton className="h-8 w-12" />
              ) : (
                <div className={`text-2xl font-bold font-mono ${(summary?.flaggedCount || 0) > 0 ? "text-destructive" : ""}`} data-testid="stat-flags">
                  {summary?.flaggedCount || 0}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <Card className="border-border/50">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <Activity className="w-5 h-5 text-primary" />
                Recent Inter-Branch Activity
              </CardTitle>
              <CardDescription>Latest cryptographically secured transfers.</CardDescription>
            </div>
            <Link href="/transactions" className="text-sm text-primary hover:underline font-mono" data-testid="link-all-tx">
              VIEW_ALL
            </Link>
          </CardHeader>
          <CardContent>
            {isSummaryLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : !summary?.recentActivity || summary.recentActivity.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground border border-dashed border-border rounded-lg">
                <ListOrdered className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="font-mono text-sm uppercase">No recent activity detected</p>
              </div>
            ) : (
              <div className="space-y-3">
                {summary.recentActivity.map((tx) => {
                  const isSender = tx.senderId === user?.id;
                  
                  return (
                    <div key={tx.id} className="flex items-center justify-between p-3 rounded-lg border border-border/50 bg-card hover:bg-accent/50 transition-colors" data-testid={`tx-row-${tx.transactionId}`}>
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isSender ? 'bg-blue-500/10 text-blue-500' : 'bg-green-500/10 text-green-500'}`}>
                          {isSender ? <ArrowUpRight className="w-5 h-5" /> : <ArrowDownLeft className="w-5 h-5" />}
                        </div>
                        <div>
                          <p className="font-semibold text-sm">
                            {isSender ? `To: ${tx.recipientName}` : `From: ${tx.senderName}`}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs text-muted-foreground font-mono">
                              {format(new Date(tx.timestamp), 'yyyy-MM-dd HH:mm:ss')}
                            </span>
                            {tx.fraudFlag && (
                              <Badge variant="destructive" className="text-[10px] h-4 px-1 py-0 uppercase">Flagged</Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <div className="text-right">
                        <p className={`font-mono font-bold ${isSender ? '' : 'text-green-500'}`}>
                          {isSender ? '-' : '+'}${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </p>
                        <p className="text-[10px] text-muted-foreground font-mono uppercase mt-1">
                          BLK: {tx.blockIndex || 'PENDING'}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
