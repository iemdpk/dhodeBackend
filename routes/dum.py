from office365.runtime.auth.client_credential import ClientCredential
from office365.sharepoint.client_context import ClientContext

# SharePoint configuration
tenant_url = "https://ekshvara.sharepoint.com"
client_id = "fa4c9086-e925-418b-9230-022c0a8c4de6"
client_secret = "EZZ8Q~2xCEOLRdxxIxxNxFOGKSfDOACAi89Lta~l"
site_url = "https://ekshvara.sharepoint.com/sites/Dhode"
list_name = "Orders"  


bucket_id = input(" Bucket ID")
name = input(" name")
address = input(" address")
phone = input(" phone")
email = input(" email")
order = input(" order")
status = input(" status")
totalPrice = input(" totalPrice")

# Function to insert data into SharePoint list
def insert_item_to_sharepoint():
    # Authenticate
    credentials = ClientCredential(client_id, client_secret)
    ctx = ClientContext(site_url).with_credentials(credentials)

    # Data to insert
    item_data = {
        "bucketId": "BucketId", 
        "name":"Deepak Mishra",
        "address":"address",
        "phone":"phone",
        "email":"email",
        "order":"order",
        "status":"status",
        "totalPrice":"totalPrice",
    }

    # Add item to the SharePoint list
    target_list = ctx.web.lists.get_by_title(list_name)
    item = target_list.add_item(item_data)
    ctx.execute_query()

    print("Item inserted successfully:", item.properties)

# Main function
if __name__ == "__main__":
    try:
        insert_item_to_sharepoint()
    except Exception as e:
        print("An error occurred:", str(e))