"""Live end-to-end test. 1) start the backend:  uvicorn app.main:app   2) run:  python tests/live_test.py
Checks: register -> create/join session -> WebSocket code sync, chat and WebRTC signaling relay."""
import asyncio, json, httpx, websockets
B="http://127.0.0.1:8000"
async def main():
    async with httpx.AsyncClient() as c:
        async def reg(n,e,r):
            return (await c.post(B+"/api/auth/register",json={"name":n,"email":e,"password":"secret1","role":r})).json()["access_token"]
        mt=await reg("Mia","m@x.com","mentor"); st=await reg("Sam","s@x.com","student")
        sid=(await c.post(B+"/api/sessions/create",headers={"Authorization":"Bearer "+mt})).json()["id"]
        await c.post(B+"/api/sessions/join",headers={"Authorization":"Bearer "+st},json={"session_id":sid})
    async with websockets.connect(f"ws://127.0.0.1:8000/ws/session/{sid}?token={mt}") as wm:
        print("m init", json.loads(await wm.recv())["type"])
        async with websockets.connect(f"ws://127.0.0.1:8000/ws/session/{sid}?token={st}") as ws:
            print("s init peers", json.loads(await ws.recv())["peers"])
            print("m got", json.loads(await wm.recv())["type"])
            await wm.send(json.dumps({"type":"code","code":"print(1)"}))
            print("s got code", json.loads(await ws.recv())["code"])
            await ws.send(json.dumps({"type":"chat","message":"Hello"}))
            print("m got chat", json.loads(await wm.recv())["message"], "| s got chat", json.loads(await ws.recv())["message"])
            await wm.send(json.dumps({"type":"offer","sdp":"x"}))
            print("s got", json.loads(await ws.recv())["type"])
    print("LIVE TEST PASSED")
asyncio.run(asyncio.wait_for(main(),30))
