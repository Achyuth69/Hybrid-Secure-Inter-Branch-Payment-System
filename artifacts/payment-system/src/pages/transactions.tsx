import { useState } from "react";
import { MainLayout } from "@/components/layout/main-layout";
import { useGetTransactions, getGetTransactionsQueryKey, useGetMe, getGetMeQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Search, ShieldAlert, ShieldCheck, ArrowUpRight, ArrowDownLeft, FileText, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";

export default function Transactions() {
  const { data: transactions, isLoading } = useGetTransactions({ limit: 100 }, { query: { queryKey: getGetTransactionsQueryKey({ limit: 100 }) } });
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTx, setSelectedTx] = useState<any>(null);
  const { data: user } = useGetMe({ query: { queryKey: getGetMeQueryKey() } });

  const filteredTransactions = transactions?.filter(tx => 
    tx.transactionId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    tx.senderName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    tx.recipientName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Ledger Logs</h1>
            <p className="text-muted-foreground font-mono text-sm mt-1 uppercase">Immutable Transaction History</p>
          </div>
          <div className="relative w-full md:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search ID or Officer..." 
              className="pl-9 font-mono"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              data-testid="input-search-tx"
            />
          </div>
        </div>

        <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="border-border/50 hover:bg-transparent">
                  <TableHead className="font-mono text-xs uppercase">Timestamp</TableHead>
                  <TableHead className="font-mono text-xs uppercase">TX_ID</TableHead>
                  <TableHead className="font-mono text-xs uppercase">Direction</TableHead>
                  <TableHead className="font-mono text-xs uppercase text-right">Amount</TableHead>
                  <TableHead className="font-mono text-xs uppercase text-center">Status</TableHead>
                  <TableHead className="font-mono text-xs uppercase text-center">Security</TableHead>
                  <TableHead className="font-mono text-xs uppercase text-right">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16 mx-auto" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16 mx-auto" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : filteredTransactions?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground font-mono">
                      No records found matching criteria.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTransactions?.map((tx) => {
                    const isSender = tx.senderId === user?.id;
                    return (
                      <TableRow key={tx.id} className="border-border/50 hover:bg-accent/50 transition-colors" data-testid={`tx-row-${tx.transactionId}`}>
                        <TableCell className="font-mono text-xs whitespace-nowrap">
                          {format(new Date(tx.timestamp), 'yyyy-MM-dd HH:mm:ss')}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground truncate max-w-[120px]" title={tx.transactionId}>
                          {tx.transactionId.substring(0, 12)}...
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {isSender ? (
                              <ArrowUpRight className="w-4 h-4 text-blue-500" />
                            ) : (
                              <ArrowDownLeft className="w-4 h-4 text-green-500" />
                            )}
                            <span className="text-sm font-semibold">
                              {isSender ? `To: ${tx.recipientName}` : `From: ${tx.senderName}`}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className={`text-right font-mono font-bold ${isSender ? '' : 'text-green-500'}`}>
                          {isSender ? '-' : '+'}${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className="font-mono text-[10px] uppercase">{tx.status}</Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-1">
                            {tx.fraudFlag ? (
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger>
                                    <ShieldAlert className="w-4 h-4 text-destructive" />
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>Fraud Flag: {tx.fraudReason}</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            ) : (
                              <ShieldCheck className="w-4 h-4 text-green-500" />
                            )}
                            {tx.signatureValid !== false ? (
                              <CheckCircle2 className="w-4 h-4 text-primary" />
                            ) : (
                              <AlertTriangle className="w-4 h-4 text-destructive" />
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setSelectedTx(tx)} data-testid={`btn-details-${tx.transactionId}`}>
                                <FileText className="h-4 w-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-2xl border-border bg-card">
                              <DialogHeader>
                                <DialogTitle className="font-mono uppercase tracking-widest text-primary flex items-center gap-2">
                                  <ShieldCheck className="w-5 h-5" />
                                  Transaction Dossier
                                </DialogTitle>
                              </DialogHeader>
                              {selectedTx && (
                                <div className="space-y-4 mt-4">
                                  <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                      <p className="text-[10px] text-muted-foreground uppercase font-mono">Transaction ID</p>
                                      <p className="text-xs font-mono font-medium">{selectedTx.transactionId}</p>
                                    </div>
                                    <div className="space-y-1">
                                      <p className="text-[10px] text-muted-foreground uppercase font-mono">Timestamp</p>
                                      <p className="text-xs font-mono font-medium">{format(new Date(selectedTx.timestamp), 'yyyy-MM-dd HH:mm:ss.SSS')}</p>
                                    </div>
                                    <div className="space-y-1">
                                      <p className="text-[10px] text-muted-foreground uppercase font-mono">Sender</p>
                                      <p className="text-sm font-semibold">{selectedTx.senderName}</p>
                                    </div>
                                    <div className="space-y-1">
                                      <p className="text-[10px] text-muted-foreground uppercase font-mono">Recipient</p>
                                      <p className="text-sm font-semibold">{selectedTx.recipientName}</p>
                                    </div>
                                  </div>
                                  
                                  <div className="grid grid-cols-2 gap-4 bg-muted/30 p-3 rounded-lg border border-border/50">
                                    <div className="space-y-1">
                                      <p className="text-[10px] text-muted-foreground uppercase font-mono">Amount</p>
                                      <p className="text-lg font-bold font-mono text-primary">${selectedTx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
                                    </div>
                                    <div className="space-y-1">
                                      <p className="text-[10px] text-muted-foreground uppercase font-mono">Block Index</p>
                                      <p className="text-lg font-bold font-mono">{selectedTx.blockIndex || 'PENDING'}</p>
                                    </div>
                                  </div>

                                  {selectedTx.note && (
                                    <div className="space-y-1">
                                      <p className="text-[10px] text-muted-foreground uppercase font-mono">Decrypted Memo</p>
                                      <p className="text-sm italic border-l-2 border-primary/50 pl-2">{selectedTx.note}</p>
                                    </div>
                                  )}

                                  <div className="space-y-2">
                                    <p className="text-[10px] text-muted-foreground uppercase font-mono">Cryptographic Signature</p>
                                    <div className="bg-background/80 border border-border p-2 rounded text-[10px] font-mono overflow-x-auto break-all max-h-24 overflow-y-auto">
                                      {selectedTx.signature || "N/A"}
                                    </div>
                                  </div>

                                  <div className="space-y-2">
                                    <p className="text-[10px] text-muted-foreground uppercase font-mono">AES Encrypted Payload</p>
                                    <div className="bg-background/80 border border-border p-2 rounded text-[10px] font-mono overflow-x-auto break-all max-h-24 overflow-y-auto">
                                      {selectedTx.encryptedData || "N/A"}
                                    </div>
                                  </div>

                                  {selectedTx.fraudFlag && (
                                    <Alert variant="destructive" className="bg-destructive/10 border-destructive/20">
                                      <ShieldAlert className="h-4 w-4" />
                                      <AlertTitle>Security Alert</AlertTitle>
                                      <AlertDescription className="font-mono text-xs mt-1">
                                        {selectedTx.fraudReason}
                                      </AlertDescription>
                                    </Alert>
                                  )}
                                </div>
                              )}
                            </DialogContent>
                          </Dialog>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}

// Needed import for Tooltip
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
