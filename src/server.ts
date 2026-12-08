import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

// Hosting compresses every response at the edge. Never compress a body (gzip, brotli,
// CompressionStream) or set content-encoding here or in a server route: the body gets encoded
// twice and renders garbled.

async function handlePlaidRequest(request: Request, env: unknown): Promise<Response | null> {
 const url=new URL(request.url);
 if(url.pathname!=="/api/plaid/create-link-token"&&url.pathname!=="/api/plaid/exchange-public-token")return null;
 const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
 if(request.method!=="POST")return json({error:"Method not allowed."},405);
 const bindings=(env??{}) as Record<string,string|undefined>,clientId=bindings.PLAID_CLIENT_ID,secret=bindings.PLAID_SECRET;
 if(!clientId||!secret)return json({error:"Plaid Sandbox keys are not configured on the Cloudflare Worker yet."},503);
 try{
  if(url.pathname.endsWith("create-link-token")){
   const res=await fetch("https://sandbox.plaid.com/link/token/create",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({client_id:clientId,secret,client_name:"MoneyHub",language:"en",country_codes:["US"],user:{client_user_id:"moneyhub-sandbox-user"},products:["transactions"],transactions:{days_requested:30}})});
   const data=await res.json() as Record<string,unknown>;if(!res.ok)return json({error:data.error_message||"Plaid could not create a Link token."},502);return json({link_token:data.link_token});
  }
  const body=await request.json() as {public_token?:string};if(!body.public_token||typeof body.public_token!=="string")return json({error:"A valid Plaid public token is required."},400);
  const exchangeRes=await fetch("https://sandbox.plaid.com/item/public_token/exchange",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({client_id:clientId,secret,public_token:body.public_token})});
  const exchange=await exchangeRes.json() as {access_token?:string;error_message?:string};if(!exchangeRes.ok||!exchange.access_token)return json({error:exchange.error_message||"Plaid could not exchange the temporary token."},502);
  const accountsRes=await fetch("https://sandbox.plaid.com/accounts/get",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({client_id:clientId,secret,access_token:exchange.access_token})});
  const accountData=await accountsRes.json() as {accounts?:unknown[];error_message?:string};if(!accountsRes.ok)return json({error:accountData.error_message||"Plaid could not retrieve test account details."},502);
  // The permanent access token is intentionally not sent to the browser or persisted by this demo.
  return json({accounts:accountData.accounts||[],connected:true});
 }catch{return json({error:"Plaid Sandbox request failed. Check the Worker secrets and try again."},500);}
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const plaidResponse = await handlePlaidRequest(request, env);
      if (plaidResponse) return plaidResponse;
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
