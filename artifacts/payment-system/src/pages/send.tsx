import { useState } from "react";
import { MainLayout } from "@/components/layout/main-layout";
import { useListUsers, useSendMoney, getGetTransactionSummaryQueryKey, getGetTransactionsQueryKey, getListUsersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Send, AlertTriangle, ShieldCheck, Lock, Activity, FileText } from "lucide-react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Textarea } from "@/components/ui/textarea";

const sendMoneySchema = z.object({
  recipientId: z.coerce.number().min(1, "Recipient is required"),
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  note: z.string().optional(),
});

type SendMoneyFormValues = z.infer<typeof sendMoneySchema>;

export default function SendMoney() {
  const { data: users, isLoading: isLoadingUsers } = useListUsers({ query: { queryKey: getListUsersQueryKey() } });
  const sendMoneyMutation = useSendMoney();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [txResult, setTxResult] = useState<any>(null);

  const form = useForm<SendMoneyFormValues>({
    resolver: zodResolver(sendMoneySchema),
    defaultValues: {
      recipientId: 0,
      amount: 0,
      note: "",
    },
  });

  const watchAmount = form.watch("amount");
  const isHighValue = watchAmount > 10000;

  const onSubmit = (data: SendMoneyFormValues) => {
    sendMoneyMutation.mutate({ data }, {
      onSuccess: (res) => {
        setTxResult(res);
        toast({
          title: "Transaction Initiated",
          description: "Cryptographic signing successful. Block pending.",
        });
        queryClient.invalidateQueries({ queryKey: getGetTransactionSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetTransactionsQueryKey() });
        form.reset();
      },
      onError: (error: any) => {
        toast({
          title: "Transaction Failed",
          description: error.message || "Cryptographic verification failed.",
          variant: "destructive",
        });
      }
    });
  };

  return (
    <MainLayout>
      <div className="space-y-6 max-w-4xl mx-auto">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Initiate Transfer</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1 uppercase">Secure Inter-Branch Protocol Active</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-border/50 bg-card/50 backdrop-blur-sm shadow-md">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Send className="w-5 h-5 text-primary" />
                Transfer Configuration
              </CardTitle>
              <CardDescription>All fields are cryptographically signed before transmission.</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="recipientId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Recipient Officer / Branch</FormLabel>
                        <Select 
                          onValueChange={field.onChange} 
                          defaultValue={field.value ? field.value.toString() : ""}
                          disabled={isLoadingUsers}
                        >
                          <FormControl>
                            <SelectTrigger className="font-mono" data-testid="select-recipient">
                              <SelectValue placeholder="Select secure recipient" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {users?.map((user) => (
                              <SelectItem key={user.id} value={user.id.toString()}>
                                {user.username} ({user.branch || 'UNASSIGNED'})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="amount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Transfer Amount (USD)</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" min="0" placeholder="0.00" className="font-mono text-lg" {...field} data-testid="input-amount" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {isHighValue && (
                    <Alert variant="destructive" className="bg-destructive/10 text-destructive border-destructive/20">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertTitle>High Value Transfer</AlertTitle>
                      <AlertDescription className="text-xs mt-1 uppercase font-mono">
                        This amount exceeds the standard threshold. Extra verification steps and fraud monitoring will be applied to this transaction.
                      </AlertDescription>
                    </Alert>
                  )}

                  <FormField
                    control={form.control}
                    name="note"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Secure Memo (Optional)</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Enter encrypted memo..." className="resize-none font-mono text-sm" {...field} data-testid="input-note" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button 
                    type="submit" 
                    className="w-full font-mono uppercase tracking-wider mt-2" 
                    disabled={sendMoneyMutation.isPending}
                    data-testid="button-submit-transfer"
                  >
                    {sendMoneyMutation.isPending ? "Encrypting & Signing..." : "Sign & Transmit"}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card className="border-primary/20 bg-primary/5">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-primary uppercase font-mono flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4" />
                  Protocol Information
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground font-mono space-y-2">
                <p>• Data is encrypted via AES-256-GCM before transmission.</p>
                <p>• Digital signatures use RSA-2048 with SHA-256 hash.</p>
                <p>• Transactions are immutable once appended to the ledger.</p>
                <p>• Heuristic fraud detection is active on all nodes.</p>
              </CardContent>
            </Card>

            {txResult && (
              <Card className="border-green-500/30 bg-green-500/5 shadow-sm animate-in fade-in zoom-in duration-300">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-green-500 uppercase font-mono flex items-center gap-2">
                    <Activity className="w-4 h-4" />
                    Transmission Report
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase font-mono">Transaction ID</p>
                    <p className="text-xs font-mono font-medium truncate" data-testid="tx-result-id">{txResult.transactionId}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase font-mono">AES Encrypted Payload</p>
                    <div className="bg-background/80 border border-border p-2 rounded text-[10px] font-mono overflow-x-auto break-all max-h-24 overflow-y-auto">
                      {txResult.encryptedData || "N/A"}
                    </div>
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase font-mono">RSA Digital Signature</p>
                    <div className="bg-background/80 border border-border p-2 rounded text-[10px] font-mono overflow-x-auto break-all max-h-24 overflow-y-auto">
                      {txResult.signature || "N/A"}
                    </div>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-border/50">
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase font-mono">Block Index</p>
                      <p className="text-xs font-mono font-bold text-primary">{txResult.blockIndex}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-muted-foreground uppercase font-mono">Status</p>
                      <p className="text-xs font-mono font-bold text-green-500">{txResult.status}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
