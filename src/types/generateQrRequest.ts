export interface RequestQrPaymentResponse
{
	qr: string,
	amount: number,
	md5: string
	transactionId: string;
}
export interface RequestQrPaymentRequest
{
	amount: number,
	transactionId: string,
	email: string,
	userName: string
	currency: string
	payMethod: string
	orderId: string
}