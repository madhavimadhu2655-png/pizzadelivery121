import requests
import sys
import json
from datetime import datetime

class PizzaBuilderAPITester:
    def __init__(self, base_url="https://pizza-builder-pro-1.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.admin_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if headers:
            test_headers.update(headers)
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            if not success:
                details += f", Expected: {expected_status}"
                try:
                    error_data = response.json()
                    details += f", Response: {error_data}"
                except:
                    details += f", Response: {response.text[:100]}"

            self.log_test(name, success, details)
            return success, response.json() if success and response.content else {}

        except Exception as e:
            self.log_test(name, False, f"Error: {str(e)}")
            return False, {}

    def test_health_check(self):
        """Test basic health endpoints"""
        print("\n🔍 Testing Health Endpoints...")
        self.run_test("API Root", "GET", "", 200)
        self.run_test("Health Check", "GET", "health", 200)

    def test_user_registration(self):
        """Test user registration"""
        print("\n🔍 Testing User Registration...")
        test_user_data = {
            "name": "Test User",
            "email": f"testuser_{datetime.now().strftime('%H%M%S')}@example.com",
            "password": "TestPass123!"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=test_user_data
        )
        
        if success and response.get('_id'):
            # Store user token for later tests
            self.test_user_email = test_user_data['email']
            return True
        return False

    def test_user_login(self):
        """Test user login"""
        print("\n🔍 Testing User Login...")
        if hasattr(self, 'test_user_email'):
            login_data = {
                "email": self.test_user_email,
                "password": "TestPass123!"
            }
            success, response = self.run_test(
                "User Login",
                "POST",
                "auth/login",
                200,
                data=login_data
            )
            return success
        else:
            self.log_test("User Login", False, "No test user available")
            return False

    def test_admin_login(self):
        """Test admin login with provided credentials"""
        print("\n🔍 Testing Admin Login...")
        admin_data = {
            "email": "admin@pizzabuilder.com",
            "password": "Admin@123"
        }
        
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data=admin_data
        )
        
        if success and response.get('role') == 'admin':
            # Store admin token for later tests (would need to extract from cookies in real scenario)
            self.admin_email = admin_data['email']
            return True
        return False

    def test_pizza_endpoints(self):
        """Test pizza-related endpoints"""
        print("\n🔍 Testing Pizza Endpoints...")
        
        # Test get pizzas
        success, pizzas = self.run_test("Get Pizza Varieties", "GET", "pizzas", 200)
        if success and isinstance(pizzas, list) and len(pizzas) > 0:
            self.log_test("Pizza Varieties Data", True, f"Found {len(pizzas)} pizzas")
        elif success:
            self.log_test("Pizza Varieties Data", False, "No pizzas found")

    def test_ingredients_endpoints(self):
        """Test ingredients endpoints"""
        print("\n🔍 Testing Ingredients Endpoints...")
        
        # Test get all ingredients
        success, ingredients = self.run_test("Get All Ingredients", "GET", "ingredients", 200)
        if success and isinstance(ingredients, list) and len(ingredients) > 0:
            self.log_test("Ingredients Data", True, f"Found {len(ingredients)} ingredients")
            
            # Test category-specific endpoints
            categories = ['base', 'sauce', 'cheese', 'veggie', 'meat']
            for category in categories:
                cat_success, cat_ingredients = self.run_test(
                    f"Get {category.title()} Ingredients",
                    "GET",
                    f"ingredients/{category}",
                    200
                )
                if cat_success and isinstance(cat_ingredients, list):
                    self.log_test(f"{category.title()} Ingredients Data", True, f"Found {len(cat_ingredients)} items")
        elif success:
            self.log_test("Ingredients Data", False, "No ingredients found")

    def test_pizza_price_calculation(self):
        """Test pizza price calculation"""
        print("\n🔍 Testing Pizza Price Calculation...")
        
        # First get some ingredients to build a test pizza
        success, ingredients = self.run_test("Get Ingredients for Price Test", "GET", "ingredients", 200)
        if success and ingredients:
            # Find ingredients by category
            base = next((i for i in ingredients if i['category'] == 'base'), None)
            sauce = next((i for i in ingredients if i['category'] == 'sauce'), None)
            cheese = next((i for i in ingredients if i['category'] == 'cheese'), None)
            
            if base and sauce and cheese:
                pizza_data = {
                    "base_id": base['ingredient_id'],
                    "sauce_id": sauce['ingredient_id'],
                    "cheese_id": cheese['ingredient_id'],
                    "veggie_ids": [],
                    "meat_ids": []
                }
                
                price_success, price_response = self.run_test(
                    "Calculate Pizza Price",
                    "POST",
                    "orders/calculate-price",
                    200,
                    data=pizza_data
                )
                
                if price_success and 'total' in price_response:
                    self.log_test("Price Calculation Data", True, f"Total: ₹{price_response['total']}")
                    self.test_pizza_config = pizza_data  # Store for order tests
                    self.test_pizza_price = price_response['total']
                else:
                    self.log_test("Price Calculation Data", False, "No total in response")
            else:
                self.log_test("Calculate Pizza Price", False, "Missing required ingredients")

    def test_admin_stats(self):
        """Test admin statistics endpoint"""
        print("\n🔍 Testing Admin Stats...")
        
        # This would require admin authentication in real scenario
        success, stats = self.run_test("Admin Stats", "GET", "admin/stats", 200)
        if success and isinstance(stats, dict):
            expected_keys = ['total_orders', 'pending_orders', 'low_stock_count', 'total_revenue']
            has_all_keys = all(key in stats for key in expected_keys)
            self.log_test("Admin Stats Data", has_all_keys, f"Keys: {list(stats.keys())}")

    def test_admin_inventory(self):
        """Test admin inventory endpoints"""
        print("\n🔍 Testing Admin Inventory...")
        
        # Get inventory
        success, inventory = self.run_test("Get Admin Inventory", "GET", "admin/inventory", 200)
        if success and isinstance(inventory, list):
            self.log_test("Admin Inventory Data", True, f"Found {len(inventory)} items")
            
            # Test low stock endpoint
            low_stock_success, low_stock = self.run_test("Get Low Stock Items", "GET", "admin/low-stock", 200)
            if low_stock_success and isinstance(low_stock, list):
                self.log_test("Low Stock Data", True, f"Found {len(low_stock)} low stock items")

    def test_admin_orders(self):
        """Test admin orders endpoints"""
        print("\n🔍 Testing Admin Orders...")
        
        success, orders = self.run_test("Get All Orders", "GET", "admin/orders", 200)
        if success and isinstance(orders, list):
            self.log_test("Admin Orders Data", True, f"Found {len(orders)} orders")

    def run_all_tests(self):
        """Run all tests"""
        print("🚀 Starting Pizza Builder Pro API Tests...")
        print(f"Testing against: {self.base_url}")
        
        # Basic health checks
        self.test_health_check()
        
        # Authentication tests
        self.test_user_registration()
        self.test_user_login()
        self.test_admin_login()
        
        # Pizza and ingredients tests
        self.test_pizza_endpoints()
        self.test_ingredients_endpoints()
        self.test_pizza_price_calculation()
        
        # Admin tests (these might fail without proper auth)
        self.test_admin_stats()
        self.test_admin_inventory()
        self.test_admin_orders()
        
        # Print summary
        print(f"\n📊 Test Summary:")
        print(f"Tests run: {self.tests_run}")
        print(f"Tests passed: {self.tests_passed}")
        print(f"Success rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        # Return results for further processing
        return {
            "total_tests": self.tests_run,
            "passed_tests": self.tests_passed,
            "success_rate": self.tests_passed/self.tests_run*100 if self.tests_run > 0 else 0,
            "results": self.test_results
        }

def main():
    tester = PizzaBuilderAPITester()
    results = tester.run_all_tests()
    
    # Return appropriate exit code
    return 0 if results["success_rate"] > 70 else 1

if __name__ == "__main__":
    sys.exit(main())