import { useState } from "react";
import { MainLayout } from "@/components/layout/main-layout";
import { useGetPublicKeys, useSimulateAttack, useGetFraudAlerts, getGetFraudAlertsQueryKey, getGetTransactionsQueryKey, getGetBlockchainQueryKey, getGetTransactionSummaryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Shield, ShieldAlert, Key, Zap, Crosshair, AlertTriangle, Fingerprint, CheckCircle2, ShieldOff, Skull, Activity } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";

export default function Security() {
  const { data: keys, isLoading: isLoadingKeys } = useGetPublicKeys();
  const { data: alerts, isLoading: isLoadingAlerts } = useGetFraudAlerts({ query: { queryKey: getGetFraudAlertsQueryKey() } });
  const simulateAttackMutation = useSimulateAttack();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [simulationResult, setSimulationResult] = useState<any>(null);
  const [targetTxId, setTargetTxId] = useState("");

  const handleSimulate = (attackType: 'mitm' | 'replay' | 'tampering') => {
    simulateAttackMutation.mutate({ data: { attackType, transactionId: targetTxId || undefined } }, {
      onSuccess: (res) => {
        setSimulationResult(res);
        toast({
          title: "Simulation Complete",
          description: `Attack vector [${attackType.toUpperCase()}] executed.`,
          variant: res.detected ? "default" : "destructive",
        });
        // Invalidate everything since an attack might affect the chain/alerts
        queryClient.invalidateQueries({ queryKey: getGetFraudAlertsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetTransactionsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetBlockchainQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetTransactionSummaryQueryKey() });
      },
      onError: (err: any) => {
        toast({
          title: "Simulation Failed",
          description: err.message || "Failed to execute simulation.",
          variant: "destructive"
        });
      }
    });
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-destructive flex items-center gap-3">
            <Skull className="w-8 h-8" />
            Threat Simulation & Security
          </h1>
          <p className="text-muted-foreground font-mono text-sm mt-1 uppercase">Vulnerability testing and monitoring</p>
        </div>

        <Tabs defaultValue="simulations" className="w-full">
          <TabsList className="grid w-full grid-cols-2 lg:w-[400px]">
            <TabsTrigger value="simulations" className="font-mono text-xs uppercase tracking-wider">Attack Simulations</TabsTrigger>
            <TabsTrigger value="alerts" className="font-mono text-xs uppercase tracking-wider">Active Threats</TabsTrigger>
          </TabsList>
          
          <TabsContent value="simulations" className="space-y-6 mt-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-1 space-y-6">
                <Card className="border-border/50 bg-card/50">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Key className="w-5 h-5 text-primary" />
                      Node Cryptography
                    </CardTitle>
                    <CardDescription>Current active public key parameters</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {isLoadingKeys ? (
                      <Skeleton className="h-32 w-full" />
                    ) : (
                      <>
                        <div className="space-y-1">
                          <p className="text-[10px] text-muted-foreground uppercase font-mono">Algorithm</p>
                          <p className="text-sm font-mono font-bold text-primary">{keys?.algorithm} / {keys?.keySize}bit</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-[10px] text-muted-foreground uppercase font-mono">Fingerprint</p>
                          <div className="flex items-center gap-2 bg-muted/50 p-2 rounded text-xs font-mono border border-border/50">
                            <Fingerprint className="w-3 h-3 text-muted-foreground" />
                            {keys?.fingerprint || "SHA256:N/A"}
                          </div>
                        </div>
                        <div className="space-y-1">
                          <p className="text-[10px] text-muted-foreground uppercase font-mono">Public Key (Truncated)</p>
                          <div className="bg-background p-2 rounded text-[10px] font-mono border border-border/50 break-all h-20 overflow-hidden relative">
                            {keys?.publicKey}
                            <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-background to-transparent"></div>
                          </div>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>

                <Card className="border-destructive/30 bg-destructive/5">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2 text-destructive">
                      <Crosshair className="w-5 h-5" />
                      Attack Vectors
                    </CardTitle>
                    <CardDescription>Deploy simulated attacks against the network.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-xs font-mono text-muted-foreground uppercase">Target Transaction ID (Optional)</label>
                      <Input 
                        placeholder="Leave blank for random target" 
                        value={targetTxId} 
                        onChange={(e) => setTargetTxId(e.target.value)}
                        className="font-mono text-xs bg-background/50"
                        data-testid="input-target-tx"
                      />
                    </div>
                    
                    <Button 
                      variant="outline" 
                      className="w-full justify-start font-mono text-xs hover:bg-destructive/10 hover:text-destructive border-border/50"
                      onClick={() => handleSimulate('mitm')}
                      disabled={simulateAttackMutation.isPending}
                      data-testid="btn-sim-mitm"
                    >
                      <Zap className="w-4 h-4 mr-2" />
                      [MITM] Payload Interception
                    </Button>
                    <Button 
                      variant="outline" 
                      className="w-full justify-start font-mono text-xs hover:bg-destructive/10 hover:text-destructive border-border/50"
                      onClick={() => handleSimulate('replay')}
                      disabled={simulateAttackMutation.isPending}
                      data-testid="btn-sim-replay"
                    >
                      <Zap className="w-4 h-4 mr-2" />
                      [REPLAY] Transaction Duplication
                    </Button>
                    <Button 
                      variant="outline" 
                      className="w-full justify-start font-mono text-xs hover:bg-destructive/10 hover:text-destructive border-border/50"
                      onClick={() => handleSimulate('tampering')}
                      disabled={simulateAttackMutation.isPending}
                      data-testid="btn-sim-tamper"
                    >
                      <Zap className="w-4 h-4 mr-2" />
                      [TAMPER] Blockchain Alteration
                    </Button>
                  </CardContent>
                </Card>
              </div>

              <div className="lg:col-span-2">
                <Card className="h-full border-border/50 bg-card/50">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Activity className="w-5 h-5 text-primary" />
                      Simulation Telemetry
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {!simulationResult ? (
                      <div className="h-64 flex flex-col items-center justify-center text-muted-foreground border border-dashed border-border/50 rounded-lg bg-background/30">
                        <Shield className="w-12 h-12 mb-4 opacity-20" />
                        <p className="font-mono text-sm uppercase">Awaiting Simulation Data</p>
                      </div>
                    ) : (
                      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <Alert className={simulationResult.detected ? "bg-green-500/10 border-green-500/30" : "bg-destructive/20 border-destructive/50"}>
                          {simulationResult.detected ? <ShieldCheck className="h-5 w-5 !text-green-500" /> : <ShieldOff className="h-5 w-5 !text-destructive" />}
                          <AlertTitle className="font-mono uppercase tracking-wider text-lg">
                            {simulationResult.detected ? "ATTACK NEUTRALIZED" : "BREACH SUCCESSFUL"}
                          </AlertTitle>
                          <AlertDescription className="font-mono text-sm mt-2">
                            {simulationResult.description}
                          </AlertDescription>
                        </Alert>

                        <div className="space-y-3 bg-black/40 p-4 rounded-lg border border-border/50 font-mono text-xs">
                          <div className="text-muted-foreground uppercase tracking-wider mb-2 border-b border-border/50 pb-2">Execution Trace</div>
                          {simulationResult.steps?.map((step: string, i: number) => (
                            <div key={i} className="flex gap-3">
                              <span className="text-primary opacity-50">[{String(i+1).padStart(2, '0')}]</span>
                              <span className={step.toLowerCase().includes('failed') || step.toLowerCase().includes('detected') ? 'text-green-400' : step.toLowerCase().includes('success') || step.toLowerCase().includes('injected') ? 'text-destructive' : 'text-foreground'}>
                                {step}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="bg-primary/5 border border-primary/20 p-4 rounded-lg">
                          <p className="text-[10px] text-primary uppercase font-mono tracking-wider mb-1">Defense Mechanism Deployed</p>
                          <p className="font-mono text-sm text-foreground">{simulationResult.mitigationApplied}</p>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="alerts" className="mt-4">
            <Card className="border-border/50 bg-card/50">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-destructive" />
                  Active Threat Log
                </CardTitle>
                <CardDescription>Transactions flagged by heuristic monitoring.</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoadingAlerts ? (
                  <div className="space-y-3">
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                  </div>
                ) : !alerts || alerts.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground border border-dashed border-border/50 rounded-lg">
                    <CheckCircle2 className="w-12 h-12 mx-auto mb-3 text-green-500/50" />
                    <p className="font-mono text-sm uppercase">No active threats detected</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {alerts.map((alert, i) => (
                      <div key={i} className="flex flex-col md:flex-row md:items-center justify-between p-4 rounded-lg border border-destructive/30 bg-destructive/5 gap-4" data-testid={`alert-${alert.transactionId}`}>
                        <div className="flex items-start gap-3">
                          <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                          <div>
                            <p className="font-bold text-destructive text-sm font-mono uppercase">{alert.reason}</p>
                            <p className="text-xs text-muted-foreground font-mono mt-1">TX_ID: {alert.transactionId}</p>
                            <p className="text-xs text-muted-foreground font-mono mt-0.5">
                              {alert.senderName} → {alert.recipientName}
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-mono font-bold text-lg">${alert.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
                          <p className="text-xs text-muted-foreground font-mono mt-1">
                            {format(new Date(alert.timestamp), 'yyyy-MM-dd HH:mm:ss')}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}
