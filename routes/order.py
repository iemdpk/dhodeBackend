from office365.runtime.auth.client_credential import ClientCredential
from office365.sharepoint.client_context import ClientContext
import sys


TENANT_URL = "https://ekshvara.sharepoint.com"
CLIENT_ID = "fa4c9086-e925-418b-9230-022c0a8c4de6"
CLIENT_SECRET = "EZZ8Q~2xCEOLRdxxIxxNxFOGKSfDOACAi89Lta~l"
SITE_URL = "https://ekshvara.sharepoint.com/sites/Dhode"
LIST_NAME = "Orders"


credentials = ClientCredential(CLIENT_ID, CLIENT_SECRET)
ctx = ClientContext(SITE_URL).with_credentials(credentials)


item_data = {
    "bucketId": sys.argv[1],
    "name": sys.argv[2],
    "address": sys.argv[3],
    "phone": sys.argv[4],
    "email": sys.argv[5],
    "order0": sys.argv[6],
    "status": sys.argv[7],
    "totalPrice": sys.argv[8],
}


target_list = ctx.web.lists.get_by_title(LIST_NAME)
item = target_list.add_item(item_data)
ctx.execute_query()
print("This is Inserted ")