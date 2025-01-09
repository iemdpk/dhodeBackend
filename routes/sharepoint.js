const express = require('express');
const router = express.Router();
const uuid = require("uuid");
const { MongoClient } = require("mongodb");

const uri = "mongodb+srv://iemdpk:Imback2play@localserver.cwqbg.mongodb.net";
const client = new MongoClient(uri);

let main = client.db("Dhode").collection("authentication");

router.get('/share', async (req, res) => {
  const { sp } = await import("@pnp/sp");
  const { SPFetchClient } = await import("@pnp/nodejs");

  const tenantUrl = "https://ekshvara.sharepoint.com";
  const clientId = "71d39c91-605c-4032-881b-00853d566642";
  const clientSecret = "TR6nehyEUzc6+lgMwJUNiL6CWE+iJ/zNKGwZan3IgzQ=";
  const siteUrl = "https://ekshvara.sharepoint.com/sites/Dhode";

  sp.setup({
    sp: {
      fetchClientFactory: () => new SPFetchClient(tenantUrl, clientId, clientSecret),
    },
  });

  try {
    const listName = "Products";

    const data = {
      Title: "New Item",
      Order_Number: 1,
    };

    const result = await sp.web.lists.getByTitle(listName).items.add(data);

    res.status(200).json({
      message: "Item successfully inserted",
      result: result.data,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error inserting item",
      error: error.message,
    });
  }
});

module.exports = router;
