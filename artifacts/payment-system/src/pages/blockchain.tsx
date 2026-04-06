import { MainLayout } from "@/components/layout/main-layout";
import { useGetBlockchain, useValidateBlockchain, getGetBlockchainQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Link2, ShieldCheck, AlertTriangle, Lock, Hash, Clock, Database, CheckCircle2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { format } from "date-fns";

export default function BlockchainExplorer() {
  const { data: blockchain, isLoading: isLoadingChain } = useGetBlockchain({ limit: 50 }, { query: { queryKey: getGetBlockchainQueryKey({ limit: 50 }) } });
  const { data: validation, isLoading: isLoadingValidation } = useValidateBlockchain();

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Ledger Explorer</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1 uppercase">Cryptographic Chain Verification</p>
        </div>

        {/* Validation Status */}
        {isLoadingValidation ? (
          <Skeleton className="h-24 w-full" />
        ) : validation?.isValid ? (
          <Alert className="bg-green-500/10 text-green-500 border-green-500/20">
            <ShieldCheck className="h-5 w-5 !text-green-500" />
            <AlertTitle className="text-lg font-mono uppercase tracking-wider">Blockchain Integrity Verified</AlertTitle>
            <AlertDescription className="font-mono text-xs mt-1">
              Checked {validation.blocksChecked} blocks. Cryptographic chain is fully intact and secure. No tampering detected.
            </AlertDescription>
          </Alert>
        ) : (
          <Alert variant="destructive" className="bg-destructive/10 border-destructive/20">
            <AlertTriangle className="h-5 w-5" />
            <AlertTitle className="text-lg font-mono uppercase tracking-wider">Blockchain Compromised</AlertTitle>
            <AlertDescription className="font-mono text-xs mt-1">
              Validation failed. {validation?.message}. Invalid blocks: {validation?.invalidBlocks.join(', ')}.
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-4 relative">
          {/* Vertical line connecting blocks */}
          <div className="absolute left-8 top-4 bottom-4 w-0.5 bg-border/50 z-0"></div>

          {isLoadingChain ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="pl-16 relative"><Skeleton className="h-32 w-full" /></div>
            ))
          ) : (
            blockchain?.blocks.map((block, index) => (
              <div key={block.hash} className="relative z-10 pl-16 group" data-testid={`block-${block.index}`}>
                {/* Block connection node */}
                <div className="absolute left-[1.8rem] top-6 w-4 h-4 rounded-full bg-background border-2 border-primary/50 group-hover:border-primary group-hover:scale-125 transition-all shadow-[0_0_10px_rgba(var(--primary),0.5)]"></div>
                
                <Card className={`border-border/50 backdrop-blur-sm transition-colors ${index === 0 ? 'bg-primary/5 border-primary/20' : 'bg-card/80 hover:bg-card'}`}>
                  <Accordion type="single" collapsible className="w-full">
                    <AccordionItem value={`block-${block.index}`} className="border-none">
                      <AccordionTrigger className="hover:no-underline px-6 py-4">
                        <div className="flex flex-col md:flex-row md:items-center justify-between w-full pr-4 gap-4 text-left">
                          <div className="flex items-center gap-3">
                            <div className="bg-primary/10 text-primary p-2 rounded-md font-mono font-bold text-lg min-w-[3rem] text-center border border-primary/20">
                              #{block.index}
                            </div>
                            <div>
                              <div className="font-mono font-semibold text-sm flex items-center gap-2">
                                <Hash className="w-3 h-3 text-muted-foreground" />
                                <span className="truncate max-w-[200px] md:max-w-[300px]">{block.hash}</span>
                              </div>
                              <div className="text-xs text-muted-foreground font-mono flex items-center gap-2 mt-1">
                                <Clock className="w-3 h-3" />
                                {format(new Date(block.timestamp), 'yyyy-MM-dd HH:mm:ss')}
                              </div>
                            </div>
                          </div>
                          
                          <div className="hidden md:flex flex-col items-end text-xs font-mono text-muted-foreground">
                            <span>NONCE: {block.nonce}</span>
                            <span className="flex items-center gap-1"><Database className="w-3 h-3" /> TXs: {Array.isArray(block.data) ? block.data.length : 1}</span>
                          </div>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="px-6 pb-4 pt-0">
                        <div className="space-y-4 pt-4 border-t border-border/50">
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1">
                              <p className="text-[10px] text-muted-foreground uppercase font-mono flex items-center gap-1">
                                <Link2 className="w-3 h-3" /> Previous Hash
                              </p>
                              <div className="bg-background border border-border/50 p-2 rounded text-xs font-mono break-all text-muted-foreground">
                                {block.previousHash}
                              </div>
                            </div>
                            <div className="space-y-1">
                              <p className="text-[10px] text-primary uppercase font-mono flex items-center gap-1">
                                <Lock className="w-3 h-3" /> Current Hash
                              </p>
                              <div className="bg-primary/5 border border-primary/20 p-2 rounded text-xs font-mono break-all text-primary font-medium shadow-[inset_0_0_10px_rgba(var(--primary),0.05)]">
                                {block.hash}
                              </div>
                            </div>
                          </div>

                          <div className="space-y-1">
                            <p className="text-[10px] text-muted-foreground uppercase font-mono flex items-center gap-1">
                              <Database className="w-3 h-3" /> Block Payload
                            </p>
                            <div className="bg-background border border-border/50 p-3 rounded text-xs font-mono overflow-x-auto max-h-60 overflow-y-auto">
                              <pre className="text-muted-foreground">
                                {JSON.stringify(block.data, null, 2)}
                              </pre>
                            </div>
                          </div>

                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                </Card>
              </div>
            ))
          )}
        </div>
      </div>
    </MainLayout>
  );
}
