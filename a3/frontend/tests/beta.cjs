// Run with Playwright, Next production (3111) and uvicorn api.compute:app (8123).
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");

(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN});
  try {
    const p = await browser.newPage({viewport:{width:390,height:844}});
    const errors = [];
    p.on("pageerror",err=>errors.push(err.message));
    p.on("dialog",dialog=>dialog.accept());
    p.setDefaultTimeout(12000);
    await p.route("**/api/compute*",route=>route.continue({url:route.request().url().replace("3111","8123")}));
    const home = "http://127.0.0.1:3111/";
    await p.goto(home);
    await p.getByLabel('Pause wave animation').waitFor();
    const moving=async()=>{
      const frame=await p.locator("canvas").screenshot();
      await p.waitForTimeout(350);
      return !frame.equals(await p.locator("canvas").screenshot());
    };
    await p.waitForTimeout(1400);
    assert(await moving());
    await p.getByLabel('Pause wave animation').click();
    assert(!await moving());
    await p.reload();
    await p.waitForTimeout(1400);
    assert(!await moving());
    await p.getByLabel('Play wave animation').click();
    assert(await moving());
    await p.emulateMedia({reducedMotion:"reduce"});
    await p.getByLabel("Play wave animation").waitFor();
    assert(!await moving());
    console.log("Motion checks passed");
    await p.emulateMedia({reducedMotion:"no-preference"});
    for(const width of [320,390,768,1280]){
      await p.setViewportSize({width,height:844});
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
      await p.waitForTimeout(350); if(process.env.SHOTS) await p.screenshot({path:process.env.SHOTS+"/home"+width+".png"});
    }
    await p.getByText("Subscribers",{exact:true}).click();
    await p.getByText("1,240",{exact:true}).waitFor();
    await p.getByText("Explore sample →").click();
    await p.getByLabel("Numeric metric").waitFor();
    console.log("Sample opened");
    await p.keyboard.press("Control+k");
    await p.getByRole("searchbox").fill("dataset");
    await p.getByRole("searchbox").press("Enter");
    await p.getByTitle("Download dataset").waitFor();
    await p.goto(home);
    await p.setViewportSize({width:390,height:844});
    await p.getByText("Upload a file ↑").click();
    const input = p.locator("input[type=file]");
    const file = {name:"orders.csv",mimeType:"text/csv",buffer:Buffer.from("Day,Revenue,Qty\nMon,10,1\nTue,30,4\nWed,20,6")};
    await input.setInputFiles({...file,buffer:Buffer.from("A,A\nx,y")});
    await p.getByText("Upload file",{exact:true}).click();
    await p.getByText(/unique, nonempty/).waitFor();
    await input.setInputFiles(file);
    await p.getByText("Upload file",{exact:true}).click();
    await p.locator(".overviewTitle").getByText("orders.csv",{exact:true}).waitFor();
    await p.reload();
    await p.getByLabel("Numeric metric").waitFor();
    await p.getByText("View rows ↗").click();
    await p.locator("tbody").getByText("Wed").waitFor();
    const dl=p.waitForEvent("download");
    await p.locator(".chosen").getByTitle("Download dataset").click();
    assert(fs.readFileSync(await (await dl).path()).equals(file.buffer));
    await p.locator(".chosen").getByTitle("Delete dataset").click();
    await p.locator(".chosen").getByText(/saas/i).first().waitFor();
    assert.deepEqual(errors,[]);
    console.log("Upload, refresh, download and delete passed");
  } finally {await browser.close();}
})();
