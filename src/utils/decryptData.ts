let _key: CryptoKey | null = null

async function getKey (): Promise<CryptoKey>
{
	if ( _key ) return _key

	_key = await crypto.subtle.generateKey(
		{ name: "AES-GCM", length: 256 },
		false,
		[ "encrypt", "decrypt" ]
	)
	return _key
}

function toBase64 ( buf: ArrayBuffer ): string
{
	return btoa( String.fromCharCode( ...new Uint8Array( buf ) ) )
}

function fromBase64 ( str: string ): Uint8Array<ArrayBuffer>
{
	return Uint8Array.from( atob( str ), ( c ) => c.charCodeAt( 0 ) )
}

export async function encryptData ( plaintext: string ): Promise<string>
{
	const key = await getKey()

	const iv = crypto.getRandomValues( new Uint8Array( 12 ) ) as Uint8Array<ArrayBuffer>
	const encoded = new TextEncoder().encode( plaintext )

	const ciphertext = await crypto.subtle.encrypt(
		{ name: "AES-GCM", iv },
		key,
		encoded
	)

	return `${ toBase64( iv.buffer ) }.${ toBase64( ciphertext ) }`
}

export async function decryptData ( payload: string ): Promise<string>
{
	const [ ivB64, dataB64 ] = payload.split( "." )
	if ( !ivB64 || !dataB64 ) throw new Error( "Invalid encrypted payload" )

	const key = await getKey()
	const iv = fromBase64( ivB64 )
	const ciphertext = fromBase64( dataB64 )

	const decrypted = await crypto.subtle.decrypt(
		{ name: "AES-GCM", iv },
		key,
		ciphertext
	)

	return new TextDecoder().decode( decrypted )
}